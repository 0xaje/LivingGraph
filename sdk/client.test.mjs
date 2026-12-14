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
      ['api-v1/dataset/list/revision/1', 'livinggraph/version/1\nlist\t1\t1\n'],
      ['api-v2/runs/0/0', 'livinggraph/runs/page/1\t21\n' + Array.from({length: 20}, (_, index) =>
        `${21 - index}\tmean\t1\t2000\t${signer}\n`).join('')],
      ['api-v2/runs/20/21', 'livinggraph/runs/page/1\t21\n1\tmean\t1\t2000\t' + signer + '\n'],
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

test('uses the first page ceiling to page runs and reads the list dataset', async () => {
  const {client, calls} = fixture('dev', '0');
  const page = await client.collection('run');
  assert.equal(page.nextOffset, 20);
  assert.equal(page.ceiling, 21);
  assert.equal(page.items[0].id, 21);
  const last = await client.collection('run', page.nextOffset, page.ceiling);
  assert.deepEqual(last.items.map(item => item.id), [1]);
  assert.equal(last.nextOffset, null);
  assert.equal(calls.at(-1).params.height, '12');
  await assert.rejects(client.collection('run', 20), /range/);
  assert.deepEqual(await client.revision('list', 1, 10), {id: 'list', version: 1, values: [1]});
});

test('rejects wrong networks or heights and malformed identifiers', async () => {
  const {client, calls} = fixture('foreign');
  await assert.rejects(client.graph(), /does not match/);
  assert.equal(calls.length, 1);
  await assert.rejects(fixture('dev', '11').client.graph(), /requested height/);
  assert.throws(() => datasetID('../test'), /identifier/);
  assert.throws(() => integer('9007199254740993'), /range/);
});
