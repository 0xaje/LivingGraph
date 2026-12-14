import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server.address().port;
}

async function stop(server) {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

test('loopback service keeps health available, rejects invalid input and recovers after read saturation', async () => {
  const rpc = createServer(async (req, res) => {
    const parts = [];
    for await (const chunk of req) parts.push(chunk);
    const {method, params} = JSON.parse(Buffer.concat(parts).toString('utf8'));
    let result;
    if (method === 'status') {
      await delay(140);
      result = {node_info:{network:'backend-test'}, sync_info:{latest_block_height:'10'}};
    } else {
      const route = Buffer.from(params.data, 'base64').toString('utf8');
      const collection = route.includes('/list/') ? 'datasets' : route.includes('/models/') ? 'models' : 'runs';
      result = {response:{Height:'10',ResponseBase:{Data:Buffer.from(`livinggraph/${collection}/1\n`).toString('base64')}}};
    }
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({jsonrpc:'2.0', id:1, result}));
  });
  const rpcPort = await listen(rpc);
  const reservation = createServer();
  const appPort = await listen(reservation);
  await stop(reservation);
  const origin = `http://127.0.0.1:${appPort}`;
  const child = spawn(process.execPath, [fileURLToPath(new URL('server.mjs', import.meta.url))], {windowsHide:true,
    env:{...process.env, HOST:'127.0.0.1', PORT:String(appPort), LIVINGGRAPH_RPC_URL:`http://127.0.0.1:${rpcPort}`,
      LIVINGGRAPH_CHAIN_ID:'backend-test', LIVINGGRAPH_COMPUTE_REALM:'', LIVINGGRAPH_INDEX_DB:'',
      LIVINGGRAPH_INDEX_START_HEIGHT:'', LIVINGGRAPH_READ_CONCURRENCY:'2'}, stdio:['ignore','pipe','pipe']});
  const closed = once(child, 'close');
  let logs = '';
  child.stderr.on('data', chunk => { logs += chunk; });
  child.stdout.resume();
  const get = (route, options = {}) => fetch(origin + route, {...options, signal:AbortSignal.timeout(4000)});
  try {
    let health;
    for (let tries = 0; tries < 40; tries++) {
      try { health = await get('/healthz'); break; } catch { await delay(100); }
    }
    assert.equal(health?.status, 200, logs);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    const [write, limit, offset, hash] = await Promise.all([
      get('/api/signing', {method:'POST'}), get('/api/collection?kind=run&ceiling=10&offset=11'),
      get('/api/collection?kind=run&offset=1'), get('/api/transaction?hash=missing'),
    ]);
    assert.deepEqual([write.status,limit.status,offset.status,hash.status],[405,400,400,400]);
    assert.equal(write.headers.get('allow'), 'GET');
    await Promise.all([health,write,limit,offset,hash].map(response => response.json()));
    const loads = Array.from({length:6}, () => get('/api/graph'));
    assert.equal((await get('/healthz')).status, 200);
    const replies = await Promise.all(loads);
    assert.equal(replies.filter(reply => reply.status === 200).length, 2);
    assert.equal(replies.filter(reply => reply.status === 503 && reply.headers.get('retry-after') === '2').length, 4);
    await Promise.all(replies.map(response => response.json()));
    assert.equal((await get('/readyz')).status, 200);
  } finally {
    child.kill();
    await closed;
    await stop(rpc);
  }
});
