const PAGE_SIZE = 20;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const ADDRESS = /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/;
const REALM = /^gno\.land\/r\/[a-z0-9_/]+$/;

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

export class GnoClient {
  constructor({rpc, chain, datasetRealm, modelRealm, fetcher = fetch}) {
    this.rpc = new URL(rpc);
    if (!['http:', 'https:'].includes(this.rpc.protocol) || this.rpc.username || this.rpc.password ||
        !chain || !REALM.test(datasetRealm) || !REALM.test(modelRealm)) {
      throw new Error('Check the RPC, chain and realm configuration.');
    }
    this.chain = chain;
    this.datasetRealm = datasetRealm;
    this.modelRealm = modelRealm;
    this.fetcher = fetcher;
  }

  async request(method, params = {}) {
    const response = await this.fetcher(this.rpc, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({jsonrpc: '2.0', id: 1, method, params}),
      signal: AbortSignal.timeout(6000),
      redirect: 'error',
    });
    if (!response.ok) throw new Error('Gno RPC returned HTTP ' + response.status + '.');
    const payload = await response.json();
    if (!payload.result || payload.error) throw new Error('Gno RPC rejected the query.');
    return payload.result;
  }

  async status() {
    const {node_info, sync_info} = await this.request('status');
    if (node_info?.network !== this.chain) throw new Error('RPC chain does not match the configured network.');
    if (sync_info?.catching_up) throw new Error('The configured node is catching up.');
    return integer(sync_info?.latest_block_height, 1);
  }

  async render(realm, route, height) {
    const data = Buffer.from(realm + ':' + route).toString('base64');
    const result = await this.request('abci_query', {path: 'vm/qrender', data, height: String(height), prove: false});
    const response = result.response;
    const base = response?.ResponseBase ?? response?.response_base;
    const encoded = base?.Data ?? base?.data;
    // Gno v1.8.1 serves the requested version but reports zero for custom VM queries.
    const reportedHeight = integer(response?.Height ?? response?.height ?? 0);
    if (typeof encoded !== 'string' || encoded.length > 32768 || base.Error || base.error ||
        (reportedHeight !== 0 && reportedHeight !== height)) {
      throw new Error('The configured realm is unavailable at the requested height.');
    }
    return Buffer.from(encoded, 'base64').toString('utf8');
  }

  async graph(offset = 0) {
    integer(offset, 0);
    const height = await this.status();
    const [datasets, models, runs] = await Promise.all([
      this.render(this.datasetRealm, 'api-v1/list/' + offset, height),
      this.render(this.modelRealm, 'api-v1/models/' + offset, height),
      this.render(this.modelRealm, 'api-v1/runs/' + offset, height),
    ]);
    return {
      chain: this.chain, height, offset,
      datasets: decode(datasets, 'datasets', 3, (id, owner, latest) =>
        ({id: datasetID(id), owner: address(owner), latest: integer(latest, 1)})),
      models: decode(models, 'models', 5, (id, owner, dataset, method, parent) =>
        ({id: datasetID(id), owner: address(owner), dataset: datasetID(dataset),
          algorithm: algorithm(method), parent: parent ? datasetID(parent) : null})),
      runs: decode(runs, 'runs', 5, (id, model, version, milli, runner) =>
        ({id: integer(id, 1), model: datasetID(model), version: integer(version, 1),
          milli: integer(milli, -1e9, 1e9), runner: address(runner)})),
    };
  }

  async revision(id, version, height) {
    datasetID(id);
    integer(version, 1);
    integer(height, 1);
    if (height > await this.status()) throw new Error('The requested block is unavailable.');
    const response = await this.render(this.datasetRealm, 'api-v1/' + id + '/' + version, height);
    const [result] = decode(response, 'version', 3, (name, revision, values) => ({
      id: datasetID(name), version: integer(revision, 1),
      values: values.split(',').map(value => integer(value, -1e6, 1e6)),
    }));
    if (result?.id !== id || result.version !== version || result.values.length > 32) {
      throw new Error('The realm did not return the requested revision.');
    }
    return result;
  }
}
