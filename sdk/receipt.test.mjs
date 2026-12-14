import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {GnoClient} from './client.mjs';
import {receiptFromRPC} from './receipt.mjs';
import {transactionID} from './transaction-id.mjs';

const dataset = 'gno.land/r/livinggraph/dataset';
const model = 'gno.land/r/livinggraph/model';
const raw = Buffer.from('local fixture transaction bytes');
const key = transactionID(createHash('sha256').update(raw).digest('hex'));
const data = {hash: key.base64, tx: raw.toString('base64'), height: '42', index: 1};
const run = {type: 'ExecutionRecorded', pkg_path: model,
  attrs: [{key: 'run', value: '17'}, {key: 'model', value: 'baseline'},
    {key: 'version', value: '2'}, {key: 'milli', value: '36000'}]};

test('normalizes SDK, CLI and wallet hash formats', () => {
  assert.deepEqual(transactionID('0x' + key.hex.toLowerCase()), key);
  assert.deepEqual(transactionID(key.base64), key);
  assert.throws(() => transactionID(key.base64.replace(/.=$/, 'B=')), /32-byte/);
});

test('accepts a committed receipt and scopes LivingGraph events to configured realms', () => {
  const response = {ResponseBase: {Error: null, Events: [{...run, pkg_path: 'gno.land/r/other/realm'}, run]}};
  const receipt = receiptFromRPC({...data, tx_result: response}, key, 'dev', {dataset, model});
  assert.equal(receipt.status, 'confirmed');
  assert.equal(receipt.height, 42);
  assert.deepEqual(receipt.events, [{type: run.type, realm: model, index: 1,
    run: '17', model: 'baseline', version: '2', milli: '36000'}]);
  assert.throws(() => receiptFromRPC({...data, tx: 'YQ==', tx_result: response}, key, 'dev', {dataset, model}),
    /different transaction/);
  const failure = receiptFromRPC({...data, tx_result: {
    ResponseBase: {Error: {'@type': '/abci.StringError'}, Events: [run],
      Log: 'publisher or expected version does not match'},
  }}, key, 'dev', {dataset, model});
  assert.equal(failure.status, 'failed');
  assert.equal(failure.failure, 'Check the dataset owner and expected current version.');
  assert.deepEqual(failure.events, []);
  const reason = log => receiptFromRPC({...data, tx_result: {ResponseBase: {Error: {'@type': '/abci.StringError'}, Events: [], Log: log}}},
    key, 'dev', {dataset, model}).failure;
  assert.equal(reason('panic: unknown dataset version'), 'That dataset version does not exist.');
  assert.equal(reason('panic: incompatible compute units'), 'The units do not combine: addition and subtraction need equal units, multiplication a dimensionless operand.');
  assert.equal(reason('panic: division by zero'), 'The program divides by zero on this revision.');
  assert.equal(reason('something else'), 'Gno rejected execution.');
});

test('distinguishes exact not-found from chain mismatch and other RPC errors', async () => {
  let chain = 'dev';
  let detail = 'Could not find tx result for hash #' + key.hex;
  const client = new GnoClient({rpc: 'http://127.0.0.1:26657', chain: 'dev', datasetRealm: dataset, modelRealm: model,
    fetcher: async (_url, options) => {
      const {method, params} = JSON.parse(options.body);
      if (method === 'status') return Response.json({result: {node_info: {network: chain},
        sync_info: {latest_block_height: '42'}}});
      assert.equal(method, 'tx');
      assert.equal(params.hash, key.base64);
      return Response.json({error: {code: -32603, data: detail}});
    }});
  assert.deepEqual(await client.transaction(key.hex), {chain, hash: key.hex, status: 'not-found'});
  detail = 'block store unavailable';
  await assert.rejects(client.transaction(key.hex), /rejected/);
  chain = 'foreign';
  await assert.rejects(client.transaction(key.hex), /does not match/);
});

test('requires complete unambiguous LivingGraph event fields and canonical receipt encoding', () => {
  const parse = (attrs, attributes = {}) => receiptFromRPC({...data, ...attributes,
    tx_result: {ResponseBase:{Error:null, Events:[{...run, attrs}]}}}, key, 'dev', {dataset, model});
  assert.throws(() => parse(run.attrs.slice(0, -1)), /incomplete/);
  assert.throws(() => parse([...run.attrs, run.attrs[0]]), /invalid/);
  assert.throws(() => parse(run.attrs, {height:'4e1'}), /incomplete/);
  assert.throws(() => parse(run.attrs, {tx:data.tx + '\n'}), /different transaction/);
  assert.equal(parse([...run.attrs,{key:'optional-field',value:'future'}]).events.length, 1);
});
