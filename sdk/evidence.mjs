import {createHash} from 'node:crypto';
import {MAX_OBSERVATIONS, SCHEMAS, datasetID, integer, observation} from './client.mjs';
import {OperatorRequired, PROTOCOLS, calculateProgram, computeInputs, computeOperators, computeRead} from './compute.mjs';
import {receiptFromRPC} from './receipt.mjs';
import {transactionID} from './transaction-id.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function blockIdentity(client, height, header, blockHash) {
  if (header?.chain_id !== client.chain || integer(header.height, 1) !== height ||
      typeof header.time !== 'string' || !Number.isFinite(Date.parse(header.time))) throw new Error('Unexpected RPC block identity.');
  const hash = transactionID(blockHash).hex;
  const previous = header.last_block_id?.hash ? transactionID(header.last_block_id.hash).hex : null;
  return {height, hash, previous, time: header.time, count: integer(header.num_txs ?? 0, 0)};
}

export async function committedHeaders(client, start, end) {
  const {block_metas: metas} = await client.request('blockchain', {minHeight: String(start), maxHeight: String(end)});
  if (!Array.isArray(metas) || metas.length !== end - start + 1) throw new Error('Incomplete RPC block headers.');
  return metas.map((meta, offset) => blockIdentity(client, end - offset, meta?.header, meta?.block_id?.hash)).reverse();
}

export async function committedBlock(client, height) {
  const params = {height: String(height)};
  const {block, block_meta: metadata} = await client.request('block', params);
  const identity = blockIdentity(client, height, block?.header, metadata?.block_id?.hash);
  const txs = block.data?.txs ?? [];
  if (!Array.isArray(txs) || identity.count !== txs.length) throw new Error('Incomplete RPC block.');
  const receipts = [];
  if (txs.length) {
    const result = await client.request('block_results', params);
    const responses = result.results?.deliver_tx;
    if (integer(result.height, 1) !== height || !Array.isArray(responses) || responses.length !== txs.length) {
      throw new Error('Incomplete RPC block results.');
    }
    const realms = {dataset: client.datasetRealm, model: client.modelRealm, compute: client.computeRealm};
    const allowedRealms = new Set(Object.values(realms).filter(Boolean));
    for (const [index, tx] of txs.entries()) {
      const response = responses[index]?.ResponseBase;
      if (!response || !Object.hasOwn(response, 'Error')) throw new Error('Invalid RPC execution result.');
      if (response.Error !== null || !response.Events?.some(event => allowedRealms.has(event?.pkg_path))) continue;
      const raw = Buffer.from(tx, 'base64');
      if (!raw.length || raw.toString('base64') !== tx) throw new Error('Invalid RPC transaction bytes.');
      const txHash = transactionID(digest(raw));
      const receipt = receiptFromRPC({hash: txHash.base64, height, index, tx, tx_result: responses[index]}, txHash, client.chain, realms);
      if (receipt.events.length) receipts.push({receipt, tx});
    }
  }
  return {...identity, receipts};
}

async function sourceDigest(client, realm, file) {
  const result = await client.request('abci_query', {path: 'vm/qfile',
    data: Buffer.from(`${realm}/${file}`).toString('base64'), height: '0', prove: false});
  const source = result.response?.ResponseBase;
  if (source?.Error || typeof source?.Data !== 'string' || !source.Data.length) throw new Error('Realm source unavailable.');
  return digest(Buffer.from(source.Data, 'base64'));
}

export async function indexedEvent(client, block, receipt, tx, event) {
  if (event.type === 'ComputeMethodPublished') {
    const {item} = await computeRead(client, 'method', event.method);
    if (!item || item.dataset !== event.dataset || item.version !== integer(event.version, 1) || item.protocol !== event.protocol) {
      throw new Error('Compute publication did not reconcile with its realm.');
    }
    return {kind: 'compute-method', id: item.id, version: item.version, owner: item.owner, dataset: item.dataset, model: item.id};
  }
  if (event.type === 'ComputeExecutionRecorded') {
    const id = integer(event.run, 1);
    const {item: run, observedHeight} = await computeRead(client, 'run', id);
    if (!run || run.method !== event.method || run.milli !== integer(event.milli, -1e9, 1e9)) throw new Error('Compute run and event disagree.');
    const [{definitions, data}, {item: replay}, datasetSource, computeSource] = await Promise.all([
      computeInputs(client, run.method, observedHeight), computeRead(client, 'replay', id),
      sourceDigest(client, client.datasetRealm, 'dataset.gno'), sourceDigest(client, client.computeRealm, 'compute.gno'),
    ]);
    const calculated = calculateOrNull(run.method, definitions, data);
    if (!replay?.matches || replay.milli !== run.milli || (calculated !== null && run.milli !== calculated)) throw new Error('Compute results disagree.');
    const method = definitions.get(run.method);
    const operators = await operatorSources(client, definitions);
    const proof = {schema: 'livinggraph/compute-proof/1', chain: client.chain, run, methods: [...definitions.values()],
      inputs: [...data.values()].map(revision => proofInput(client, revision)), source: [
        {realm: client.datasetRealm, file: 'dataset.gno', sha256: datasetSource},
        {realm: client.computeRealm, file: 'compute.gno', sha256: computeSource}, ...operators],
      replay: {realm: replay, independentlyCalculatedMilli: calculated}, transaction: proofTransaction(block, receipt, tx, event),
      verification: calculated === null ? operatorVerification : proofVerification};
    return {kind: 'compute-run', id: String(id), version: method.version, owner: run.runner, dataset: method.dataset, model: method.id, proof};
  }
  if (event.type === 'ComputeOperatorRegistered') {
    const name = datasetID(event.operator);
    const {items} = await computeOperators(client, 0);
    let found = items.find(item => item.name === name);
    for (let offset = 20; !found && items.length === 20; offset += 20) {
      const page = await computeOperators(client, offset);
      found = page.items.find(item => item.name === name);
      if (page.items.length < 20) break;
    }
    if (!found || found.realm !== event.realm) throw new Error('Operator registration did not reconcile with its realm.');
    // Only the address that owns a gno.land/r/<address>/ namespace can deploy there, so it names the author.
    const owner = /^gno\.land\/r\/(g1[023456789acdefghjklmnpqrstuvwxyz]{38})\//.exec(found.realm)?.[1] ?? '';
    return {kind: 'compute-operator', id: name, version: 1, owner, dataset: '', model: null};
  }
  if (event.type === 'DatasetPublished') {
    const id = datasetID(event.dataset);
    const version = integer(event.version, 1);
    const object = await client.object('dataset', id);
    if (!object || object.item.latest < version) throw new Error('Dataset publication did not reconcile with its realm.');
    return {kind: 'dataset', id, version, owner: object.item.owner, dataset: id, model: null};
  }
  if (event.type === 'ModelPublished') {
    const id = datasetID(event.model);
    const object = await client.object('model', id);
    const model = object?.item;
    if (!model || model.dataset !== event.dataset || model.algorithm !== event.algorithm || (model.parent ?? '') !== event.parent) {
      throw new Error('Model publication did not reconcile with its realm.');
    }
    return {kind: 'model', id, version: 0, owner: model.owner, dataset: model.dataset, model: id};
  }

  const id = integer(event.run, 1);
  const object = await client.object('run', id);
  const run = object?.item;
  const model = object?.related.find(entry => entry.kind === 'model')?.item;
  const dataset = object?.related.find(entry => entry.kind === 'dataset')?.item;
  if (!run || !model || !dataset || run.model !== event.model || run.version !== integer(event.version, 1) || run.milli !== integer(event.milli, -1e9, 1e9)) {
    throw new Error('Execution event did not reconcile with its realm.');
  }
  const [revision, documentation, replay, datasetSource, modelSource] = await Promise.all([
    client.revision(dataset.id, run.version, object.height), client.revisionMetadata(dataset.id, run.version, object.height), client.replay(id),
    sourceDigest(client, client.datasetRealm, 'dataset.gno'), sourceDigest(client, client.modelRealm, 'model.gno'),
  ]);
  const {values} = revision;
  const calculated = model.algorithm === 'peak' ? Math.max(...values) * 1000 :
    Math.trunc(values.reduce((sum, value) => sum + value, 0) * 1000 / values.length);
  if (!replay?.matches || replay.id !== id || replay.version !== run.version || replay.milli !== run.milli || calculated !== run.milli) {
    throw new Error('The recorded, realm replay, and independent results disagree.');
  }
  const proof = {schema: 'livinggraph/run-proof/1', chain: client.chain, run, model,
    input: proofInput(client, {...revision, documentation}),
    source: [{realm: client.datasetRealm, file: 'dataset.gno', sha256: datasetSource},
      {realm: client.modelRealm, file: 'model.gno', sha256: modelSource}],
    replay: {realm: replay, independentlyCalculatedMilli: calculated},
    transaction: proofTransaction(block, receipt, tx, event), verification: proofVerification};
  return {kind: 'run', id: String(id), version: run.version, owner: run.runner, dataset: dataset.id, model: model.id, proof};
}

const proofVerification = 'RPC block and execution result reconciled against immutable realm records and independent arithmetic';
const operatorVerification = 'RPC block and execution result reconciled against immutable realm records and the chain replay; realm operators run only in Gno, so arithmetic was not recomputed offline';

function calculateOrNull(root, definitions, data) {
  try {
    return calculateProgram(root, definitions, data);
  } catch (error) {
    if (error instanceof OperatorRequired) return null;
    throw error;
  }
}

/** Source digests of every realm operator a run used, so a reader can inspect the exact code that ran. */
async function operatorSources(client, definitions) {
  const names = new Set([...definitions.values()].flatMap(method => method.operators ?? []));
  if (!names.size) return [];
  const registered = new Map();
  for (let offset = 0; registered.size < names.size; offset += 20) {
    const {items, total} = await computeOperators(client, offset);
    for (const item of items) registered.set(item.name, item);
    if (!items.length || offset + 20 >= total) break;
  }
  return Promise.all([...names].map(async name => {
    const item = registered.get(name);
    if (!item) throw new Error('A run used an unregistered operator.');
    const file = await operatorFile(client, item.realm);
    return {realm: item.realm, file, operator: name, sha256: await sourceDigest(client, item.realm, file)};
  }));
}

async function operatorFile(client, realm) {
  const result = await client.request('abci_query', {path: 'vm/qfile', data: Buffer.from(realm).toString('base64'), height: '0', prove: false});
  const listing = result.response?.ResponseBase;
  const files = typeof listing?.Data === 'string' ? Buffer.from(listing.Data, 'base64').toString('utf8').split('\n') : [];
  const file = files.find(name => /^[a-z0-9_]+\.gno$/.test(name) && !name.endsWith('_test.gno') && !name.endsWith('_filetest.gno'));
  if (listing?.Error || !file) throw new Error('Operator source unavailable.');
  return file;
}

export function proofInput(client, revision) {
  const schema = revision.schema ?? 'integer-series/1';
  // Integer inputs keep their original digest; decimal inputs commit to their schema too.
  const canonical = schema === 'integer-series/1'
    ? JSON.stringify(['livinggraph/inputs/1', client.chain, client.datasetRealm, revision.id, revision.version, revision.values])
    : JSON.stringify(['livinggraph/inputs/2', client.chain, client.datasetRealm, schema, revision.id, revision.version, revision.values]);
  const documentation = revision.documentation ?? {id: revision.id, version: revision.version, unit: null, source: null, license: null};
  const documentationHash = digest(JSON.stringify(['livinggraph/input-documentation/1', digest(canonical), documentation.unit,
    documentation.source, documentation.license]));
  return {realm: client.datasetRealm, ...revision, schema, canonical, sha256: digest(canonical), documentation, documentationHash};
}

function proofTransaction(block, receipt, tx, event) {
  return {hash: receipt.hash, rawBase64: tx, height: block.height, blockHash: block.hash,
    blockTime: block.time, index: receipt.index, event};
}

export function verifyProof(proof) {
  const {schema, chain, run, transaction, replay, source} = proof;
  const computed = schema === 'livinggraph/compute-proof/1';
  if ((!computed && schema !== 'livinggraph/run-proof/1') || typeof chain !== 'string' || !chain ||
      !Array.isArray(source) || !source.every(entry => /^[a-f0-9]{64}$/.test(entry.sha256))) throw new Error('Unsupported proof manifest.');
  const tx = Buffer.from(transaction.rawBase64, 'base64');
  if (!tx.length || tx.toString('base64') !== transaction.rawBase64 || digest(tx).toUpperCase() !== transactionID(transaction.hash).hex) {
    throw new Error('Transaction bytes do not match the proof hash.');
  }
  integer(transaction.height, 1);
  integer(transaction.index, 0);
  transactionID(transaction.blockHash);
  const id = integer(run.id, 1);
  const milli = integer(run.milli, -1e9, 1e9);
  const event = transaction.event;
  const expected = computed ? 'ComputeExecutionRecorded' : 'ExecutionRecorded';
  if (event.type !== expected || integer(event.run, 1) !== id || integer(event.milli, -1e9, 1e9) !== milli ||
      !source.some(entry => entry.realm === event.realm && entry.file === (computed ? 'compute.gno' : 'model.gno'))) {
    throw new Error('Execution event does not match the selected run.');
  }
  const inputs = computed ? proof.inputs : [proof.input];
  if (!Array.isArray(inputs) || !inputs.length || inputs.length > 96) throw new Error('Invalid proof inputs.');
  const data = new Map();
  for (const input of inputs) {
    const key = `${datasetID(input.id)}/${integer(input.version, 1)}`;
    if (data.has(key) || !SCHEMAS.has(input.schema) || !source.some(entry => entry.realm === input.realm && entry.file === 'dataset.gno') ||
        !Array.isArray(input.values) || !input.values.length || input.values.length > MAX_OBSERVATIONS ||
        input.values.some(value => typeof value !== 'number' || observation(String(value)) !== value) ||
        (input.schema === 'integer-series/1') !== input.values.every(Number.isInteger)) throw new Error('Invalid pinned input.');
    const {canonical, sha256, documentationHash} = proofInput({chain, datasetRealm: input.realm}, input);
    if (canonical !== input.canonical || sha256 !== input.sha256) throw new Error('Pinned input digest does not match.');
    if (documentationHash !== input.documentationHash || input.documentation?.id !== input.id || input.documentation?.version !== input.version) {
      throw new Error('Pinned documentation digest does not match.');
    }
    data.set(key, input);
  }
  let calculated;
  if (computed) {
    if (event.method !== run.method || !Array.isArray(proof.methods) || !proof.methods.length || proof.methods.length > 96 ||
        proof.methods.some(method => !SCHEMAS.has(method.schema) || !PROTOCOLS.has(method.protocol))) throw new Error('Invalid proof methods.');
    const definitions = new Map(proof.methods.map(method => [datasetID(method.id), method]));
    if (definitions.size !== proof.methods.length) throw new Error('Duplicate proof method.');
    calculated = calculateOrNull(run.method, definitions, data);
    if (calculated === null) {
      // A realm operator cannot be recomputed offline. The proof must name its source and rest on the chain replay.
      const used = new Set(proof.methods.flatMap(method => (method.program ?? '').split(',').filter(op => op.startsWith('x:')).map(op => op.slice(2))));
      if (!used.size || [...used].some(name => !source.some(entry => entry.operator === name)) || replay.independentlyCalculatedMilli !== null ||
          replay.realm?.matches !== true || replay.realm.milli !== milli || replay.realm.id !== id) throw new Error('Proof result does not reproduce.');
      return {schema, chain, run: id, milli, hash: transactionID(transaction.hash).hex, offline: 'chain-replay-only', operators: [...used]};
    }
  } else {
    const {input, model} = proof;
    if (event.model !== run.model || run.model !== model.id || run.version !== input.version ||
        integer(event.version, 1) !== run.version || model.dataset !== input.id || !['mean', 'peak'].includes(model.algorithm)) {
      throw new Error('Pinned model and input do not match the run.');
    }
    calculated = model.algorithm === 'peak' ? Math.max(...input.values) * 1000 :
      Math.trunc(input.values.reduce((sum, value) => sum + value, 0) * 1000 / input.values.length);
  }
  if (calculated !== milli || replay.independentlyCalculatedMilli !== milli || replay.realm?.matches !== true ||
      replay.realm.milli !== milli || replay.realm.id !== id) throw new Error('Proof result does not reproduce.');
  return {schema, chain, run: id, milli, hash: transactionID(transaction.hash).hex};
}
