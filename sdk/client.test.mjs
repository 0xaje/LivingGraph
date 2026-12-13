import test from 'node:test';
import assert from 'node:assert/strict';
import {GnoClient, datasetID, integer} from './client.mjs';

const signer = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const config = {rpc: 'http://127.0.0.1:26657', chain: 'dev',
  datasetRealm: 'gno.land/r/livinggraph/dataset', modelRealm: 'gno.land/r/livinggraph/model'};

function fixture(network, height = '12') {
  const calls = [];
  const client = new GnoClient({...config, fetcher: async (_url, options) => {
    const {method, params} = JSON.parse(options.body);
    calls.push({method, params});
    if (method === 'status') {
      return Response.json({result: {node_info: {network}, sync_info: {latest_block_height: '12'}}});
    }
    const input = Buffer.from(params.data, 'base64').toString();
    const route = input.split(':')[1];
    const rows = new Map([
      ['api-v1/list/0', 'livinggraph/datasets/1\nobservations\t' + signer + '\t2\n'],
      ['api-v1/models/0', 'livinggraph/models/1\nmean\t' + signer + '\tobservations\tmean\t\n'],
      ['api-v1/runs/0', 'livinggraph/runs/1\n1\tmean\t1\t-1000\t' + signer + '\n'],
      ['api-v1/observations/1', 'livinggraph/version/1\nobservations\t1\t-1,0,-2\n'],
    ]);
    return Response.json({result: {response: {Height: height,
      ResponseBase: {Data: Buffer.from(rows.get(route)).toString('base64')}}}});
  }});
  return {client, calls};
}

test('pins graph reads and returns an exact historical revision', async () => {
  const {client, calls} = fixture('dev');
  const graph = await client.graph();
  assert.equal(graph.chain, 'dev');
  assert.equal(graph.height, 12);
  assert.equal(graph.models[0].parent, null);
  assert.equal(graph.runs[0].milli, -1000);
  assert.equal(graph.datasets[0].latest, 2);
  assert.ok(calls.slice(1).every(call => call.params.height === '12'));
  assert.deepEqual(await client.revision('observations', 1, 12),
    {id: 'observations', version: 1, values: [-1, 0, -2]});
});

test('rejects wrong networks or heights and malformed identifiers', async () => {
  const {client, calls} = fixture('foreign');
  await assert.rejects(client.graph(), /does not match/);
  assert.equal(calls.length, 1);
  await assert.rejects(fixture('dev', '11').client.graph(), /requested height/);
  assert.throws(() => datasetID('../test'), /identifier/);
  assert.throws(() => integer('9007199254740993'), /range/);
});
