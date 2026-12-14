import {receiptFromRPC} from './receipt.mjs';
import {transactionID} from './transaction-id.mjs';

const PAGE_SIZE = 20;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const ADDRESS = /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/;
const REALM = /^gno\.land\/r\/[a-z0-9_/]+$/;
const RPC_ID = 1;
const SMALL_RPC_BYTES = 256 * 1024;
const RECEIPT_RPC_BYTES = 2 * 1024 * 1024;
const DEFAULT_BLOCK_RPC_BYTES = 16 * 1024 * 1024;
const SHARED_RPC_READS = new Set(['status', 'abci_query', 'tx', 'block', 'block_results', 'blockchain']);

export function datasetID(input) {
  if (typeof input !== 'string' || !SLUG.test(input)) throw new Error('Invalid dataset identifier.');
  return input;
}

export function integer(input, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!/^-?(?:0|[1-9][0-9]*)$/.test(input)) throw new Error('Invalid integer.');
  const value = Number(input);
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new Error('Integer out of range.');
  return value;
}

export const MAX_OBSERVATIONS = 120;
export const SCHEMAS = new Set(['integer-series/1', 'decimal-series/2']);

/** Parse one canonical observation as the dataset realm writes it: at most three decimal places, within ±1,000,000. */
export function observation(input) {
  if (typeof input !== 'string' || !/^-?(?:0|[1-9]\d{0,6})(?:\.\d{0,2}[1-9])?$/.test(input) || input === '-0') {
    throw new Error('Invalid observation.');
  }
  const value = Number(input);
  if (Math.abs(value) > 1e6 || String(value) !== input) throw new Error('Observation out of range.');
  return value;
}

/** Exact milli-units of an observation; inputs carry at most three decimal places. */
export function milliOf(value) {
  const milli = Math.round(value * 1000);
  if (!Number.isSafeInteger(milli) || Math.abs(milli) > 1e9 || Math.abs(milli / 1000 - value) > 1e-9) throw new Error('Invalid observation.');
  return milli;
}

function address(input) {
  if (!ADDRESS.test(input)) throw new Error('Invalid contributor address.');
  return input;
}

function algorithm(input) {
  if (input !== 'mean' && input !== 'peak') throw new Error('Unknown algorithm.');
  return input;
}

function decode(data, header, width, map) {
  if (!data.endsWith('\n')) throw new Error('The realm returned an incomplete page.');
  // Keep a trailing empty parent field on the final model row.
  const rows = data.slice(0, -1).split('\n');
  if (rows.shift() !== 'livinggraph/' + header + '/1' || rows.length > PAGE_SIZE) {
    throw new Error('The realm returned an incompatible page.');
  }
  return rows.map(row => {
    const fields = row.split('\t');
    if (fields.length !== width) throw new Error('The realm returned an invalid row.');
    return map(...fields);
  });
}

const resources = new Map([
  ['dataset', {collection: 'datasets', path: 'list', width: 3, decode: (id, owner, latest) =>
    ({id: datasetID(id), owner: address(owner), latest: integer(latest, 1)})}],
  ['model', {collection: 'models', path: 'models', width: 5, decode: (id, owner, dataset, method, parent) =>
    ({id: datasetID(id), owner: address(owner), dataset: datasetID(dataset),
      algorithm: algorithm(method), parent: parent ? datasetID(parent) : null})}],
  ['run', {collection: 'runs', path: 'runs', width: 5, decode: (id, model, version, milli, runner) =>
    ({id: integer(id, 1), model: datasetID(model), version: integer(version, 1),
      milli: integer(milli, -1e9, 1e9), runner: address(runner)})}],
]);

export function objectID(kind, id) {
  if (!resources.has(kind)) throw new Error('Unknown contribution type.');
  return kind === 'run' ? integer(id, 1) : datasetID(id);
}

class RPCError extends Error {
  constructor(error) {
    super('Gno RPC rejected the query.');
    this.code = error.code;
    this.detail = typeof error.data === 'string' ? error.data : error.message;
  }
}

async function boundedJSON(response, maximum) {
  if (Number(response.headers.get('content-length')) > maximum) {
    await response.body?.cancel().catch(() => {});
    throw new Error('Gno RPC response exceeds its byte limit.');
  }
  if (!response.body) throw new Error('Gno RPC response body is missing.');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) {
        await reader.cancel().catch(() => {});
        throw new Error('Gno RPC response exceeds its byte limit.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks, size)));
}

export class GnoClient {
  #active = 0;
  #reads = new Map();

  constructor({rpc, chain, datasetRealm, modelRealm, computeRealm, fetcher = fetch, maxConcurrent = 48,
    blockMaxBytes = DEFAULT_BLOCK_RPC_BYTES}) {
    this.rpc = new URL(rpc);
    if (!['http:', 'https:'].includes(this.rpc.protocol) || this.rpc.username || this.rpc.password ||
        !chain || !REALM.test(datasetRealm) || !REALM.test(modelRealm) || (computeRealm && !REALM.test(computeRealm)) ||
        new Set([datasetRealm, modelRealm, ...(computeRealm ? [computeRealm] : [])]).size !== (computeRealm ? 3 : 2)) {
      throw new Error('Check the RPC, chain and realm configuration.');
    }
    this.chain = chain;
    this.datasetRealm = datasetRealm;
    this.modelRealm = modelRealm;
    this.computeRealm = computeRealm;
    this.fetcher = fetcher;
    this.maxConcurrent = integer(maxConcurrent, 1, 256);
    this.blockMaxBytes = integer(blockMaxBytes, SMALL_RPC_BYTES, 192 * 1024 * 1024);
  }

  async request(method, params = {}) {
    const body = JSON.stringify({jsonrpc: '2.0', id: RPC_ID, method, params});
    if (!SHARED_RPC_READS.has(method)) return this.#send(method, body);
    const active = this.#reads.get(body);
    if (active) return active;
    const request = this.#send(method, body);
    this.#reads.set(body, request);
    try {
      return await request;
    } finally {
      this.#reads.delete(body);
    }
  }

  async #send(method, body) {
    if (this.#active >= this.maxConcurrent) throw new Error('Gno RPC read concurrency is exhausted.');
    this.#active++;
    try {
      const response = await this.fetcher(this.rpc, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body,
        signal: AbortSignal.timeout(6000),
        redirect: 'error',
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        throw new Error('Gno RPC returned HTTP ' + response.status + '.');
      }
      const limit = method === 'block' || method === 'block_results' ? this.blockMaxBytes :
        method === 'tx' ? RECEIPT_RPC_BYTES : SMALL_RPC_BYTES;
      const payload = await boundedJSON(response, limit);
      if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
          (Object.hasOwn(payload, 'id') && payload.id !== RPC_ID && payload.id !== String(RPC_ID))) {
        throw new Error('Gno RPC returned an unexpected response envelope.');
      }
      if (payload.error) throw new RPCError(payload.error);
      if (!payload.result || typeof payload.result !== 'object') throw new Error('Gno RPC returned no result.');
      return payload.result;
    } finally {
      this.#active--;
    }
  }

  async status() {
    const {node_info, sync_info} = await this.request('status');
    if (node_info?.network !== this.chain) throw new Error('RPC chain does not match the configured network.');
    if (sync_info?.catching_up) throw new Error('The configured node is catching up.');
    return integer(sync_info?.latest_block_height, 1);
  }

  async readHeight(requested) {
    const height = await this.status();
    if (requested === undefined) return height;
    const pinned = integer(requested, 1);
    if (pinned > height) throw new Error('The requested block is unavailable.');
    return pinned;
  }

  async transaction(input) {
    const hash = transactionID(input);
    await this.status();
    let result;
    try {
      result = await this.request('tx', {hash: hash.base64});
    } catch (error) {
      if (error instanceof RPCError && error.code === -32603 &&
          error.detail?.includes('Could not find tx result for hash #' + hash.hex)) {
        return {chain: this.chain, hash: hash.hex, status: 'not-found'};
      }
      throw error;
    }
    return receiptFromRPC(result, hash, this.chain, {dataset: this.datasetRealm, model: this.modelRealm, compute: this.computeRealm});
  }

  async render(realm, route, height) {
    const data = Buffer.from(realm + ':' + route).toString('base64');
    const result = await this.request('abci_query', {path: 'vm/qrender', data, height: String(height), prove: false});
    const response = result.response;
    const base = response?.ResponseBase ?? response?.response_base;
    const encoded = base?.Data ?? base?.data;
    // A custom VM query can report zero. Do not use this as proof of historical block state.
    const reportedHeight = integer(response?.Height ?? response?.height ?? 0);
    if (typeof encoded !== 'string' || encoded.length > 32768 || base.Error || base.error ||
        (reportedHeight !== 0 && reportedHeight !== height)) {
      throw new Error('The configured realm is unavailable at the requested height.');
    }
    return Buffer.from(encoded, 'base64').toString('utf8');
  }

  realmFor(kind) {
    if (kind === 'compute') return this.computeRealm;
    return kind === 'dataset' ? this.datasetRealm : this.modelRealm;
  }

  async readObjects(kind, route, height) {
    const schema = resources.get(kind);
    const source = await this.render(this.realmFor(kind), route, height);
    return decode(source, schema.collection, schema.width, schema.decode);
  }

  async graph(offset = 0) {
    integer(offset, 0);
    const height = await this.status();
    const pages = await Promise.all([...resources].map(async ([kind, schema]) => [
      schema.collection, await this.readObjects(kind, 'api-v1/' + schema.path + '/' + offset, height),
    ]));
    return {chain: this.chain, height, offset, realms: {dataset: this.datasetRealm, model: this.modelRealm},
      ...Object.fromEntries(pages)};
  }

  async collection(kind, offset = 0, ceiling = 0) {
    const schema = resources.get(kind);
    if (!schema) throw new Error('Unknown contribution type.');
    offset = integer(offset, 0);
    ceiling = integer(ceiling, offset);
    const observedHeight = await this.status();
    const realm = this.realmFor(kind);
    const page = await this.render(realm, `api-v2/${schema.path}/${offset}/${ceiling}`, observedHeight);
    const end = page.indexOf('\n');
    const [header, limit] = page.slice(0, end).split('\t');
    const bound = integer(limit, offset);
    if (end < 0 || header !== `livinggraph/${schema.collection}/page/1` || (ceiling && bound !== ceiling)) {
      throw new Error('The realm returned an incompatible collection page.');
    }
    const items = decode(`livinggraph/${schema.collection}/1\n${page.slice(end + 1)}`, schema.collection, schema.width, schema.decode);
    if (items.length !== Math.min(PAGE_SIZE, bound - offset) || (kind === 'run' && items.some((item, i) => item.id !== bound - offset - i))) {
      throw new Error('The realm returned an inconsistent collection page.');
    }
    return {chain: this.chain, realm, observedHeight, kind, offset, ceiling: bound, items,
      nextOffset: offset + items.length < bound ? offset + items.length : null};
  }

  async object(kind, id) {
    const key = objectID(kind, id);
    const height = await this.status();
    const read = async (type, identifier) => {
      const rows = await this.readObjects(type, 'api-v1/' + type + '/' + identifier + '/detail', height);
      if (rows.length > 1 || (rows.length && rows[0].id !== identifier)) {
        throw new Error('The realm did not return the requested contribution.');
      }
      return rows[0] ?? null;
    };
    const item = await read(kind, key);
    if (!item) return null;
    const related = [];
    if (kind === 'run') {
      const model = await read('model', item.model);
      if (model) {
        related.push({kind: 'model', item: model});
        const dataset = await read('dataset', model.dataset);
        if (dataset) related.push({kind: 'dataset', item: dataset});
      }
    }
    return {item, related, chain: this.chain, height, realm: this.realmFor(kind)};
  }

  async replay(id) {
    const key = objectID('run', id);
    const height = await this.status();
    const response = await this.render(this.modelRealm, 'api-v1/run/' + key + '/replay', height);
    const rows = decode(response, 'replay', 4, (run, version, milli, matches) => {
      if (matches !== 'true' && matches !== 'false') throw new Error('Invalid realm replay result.');
      return {id: integer(run, 1), version: integer(version, 1), milli: integer(milli, -1e9, 1e9),
        matches: matches === 'true'};
    });
    if (rows.length > 1 || (rows.length && rows[0].id !== key)) {
      throw new Error('The realm did not replay the requested run.');
    }
    return rows[0] ?? null;
  }

  async revision(id, version, height) {
    datasetID(id);
    integer(version, 1);
    integer(height, 1);
    await this.readHeight(height);
    // Realms from ADR 0005 serve every revision with its schema. Earlier realms only serve integer series.
    const typed = await this.render(this.datasetRealm, `api-v2/dataset/${id}/revision/${version}`, height);
    let rows;
    if (typed.startsWith('livinggraph/version/2\n')) {
      const lines = typed.slice(0, -1).split('\n').slice(1);
      if (!typed.endsWith('\n') || lines.length !== 1) throw new Error('The realm returned an incompatible page.');
      const fields = lines[0].split('\t');
      if (fields.length !== 4 || !SCHEMAS.has(fields[2])) throw new Error('The realm returned an invalid row.');
      const values = fields[3].split(',').map(observation);
      if ((fields[2] === 'integer-series/1') !== values.every(Number.isInteger)) throw new Error('The revision schema does not match its values.');
      rows = [{id: datasetID(fields[0]), version: integer(fields[1], 1), schema: fields[2], values}];
    } else {
      const route = id === 'list' ? 'api-v1/dataset/list/revision/' : 'api-v1/' + id + '/';
      const response = await this.render(this.datasetRealm, route + version, height);
      rows = decode(response, 'version', 3, (name, revision, values) => ({
        id: datasetID(name), version: integer(revision, 1), schema: 'integer-series/1',
        values: values.split(',').map(value => integer(value, -1e6, 1e6)),
      }));
    }
    const [result] = rows;
    if (rows.length !== 1 || result.id !== id || result.version !== version || !result.values.length || result.values.length > MAX_OBSERVATIONS) {
      throw new Error('The realm did not return the requested revision.');
    }
    return result;
  }

  /** What the run would give on the dataset's latest revision. Null when the model realm predates drift reads. */
  async drift(id) {
    const key = objectID('run', id);
    const height = await this.status();
    const response = await this.render(this.modelRealm, 'api-v1/run/' + key + '/drift', height);
    if (!response.startsWith('livinggraph/drift/1\n')) return null;
    const rows = decode(response, 'drift', 5, (run, version, milli, latest, current) => ({
      id: integer(run, 1), version: integer(version, 1), milli: integer(milli, -1e9, 1e9),
      latest: integer(latest, 1), current: integer(current, -1e9, 1e9),
    }));
    if (rows.length > 1 || (rows.length && rows[0].id !== key)) throw new Error('The realm returned the wrong drift.');
    return rows[0] ?? null;
  }

  async revisionMetadata(id, version, height) {
    datasetID(id);
    integer(version, 1);
    integer(height, 1);
    const response = await this.render(this.datasetRealm, `api-v1/dataset/${id}/metadata/${version}`, height);
    const rows = decode(response, 'metadata', 5, (name, revision, unit, source, license) => {
      const visible = /^[!-~]+$/;
      if ((unit || source || license) && (!visible.test(unit) || unit.length > 24 || !visible.test(source) || source.length > 240 ||
          !/^(?:https:\/\/|ipfs:\/\/|doi:).+/.test(source) || !visible.test(license) || license.length > 64)) {
        throw new Error('Invalid revision documentation.');
      }
      return {id: datasetID(name), version: integer(revision, 1), unit: unit || null, source: source || null, license: license || null};
    });
    const [result] = rows;
    if (rows.length !== 1 || result.id !== id || result.version !== version) throw new Error('Incorrect revision documentation.');
    return result;
  }
}
