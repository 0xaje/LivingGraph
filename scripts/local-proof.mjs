import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp, realpath, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {GnoClient} from '../sdk/client.mjs';

const chain = 'livinggraph-proof';
const rpc = 'http://127.0.0.1:26757';
const gnoweb = 'http://127.0.0.1:8899';
const explorer = 'http://127.0.0.1:4193';
const datasetRealm = 'gno.land/r/livinggraph/dataset';
const modelRealm = 'gno.land/r/livinggraph/model';
const temp = await realpath(tmpdir());
const home = await mkdtemp(path.join(temp, 'livinggraph-proof-'));
const password = randomBytes(24).toString('hex');
const children = [];

function bin(name) {
  if (!process.env.GNO_BIN) return name;
  return path.join(process.env.GNO_BIN, name + (process.platform === 'win32' ? '.exe' : ''));
}

function key(args, input = '', reject = false) {
  const result = spawnSync(bin('gnokey'), args, {input, encoding: 'utf8', timeout: 30000, windowsHide: true});
  if (result.error) throw result.error;
  const output = (result.stdout + '\n' + result.stderr).trim();
  if (reject) {
    assert.notEqual(result.status, 0, 'The adversarial transaction unexpectedly succeeded.');
    return output;
  }
  if (result.status !== 0) throw new Error(output);
  return output;
}

function launch(command, args, env = process.env) {
  const child = spawn(command, args, {env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
  children.push(child);
  let log = '';
  child.stdout.on('data', chunk => { log = (log + chunk).slice(-5000); });
  child.stderr.on('data', chunk => { log = (log + chunk).slice(-5000); });
  child.on('error', error => { log += '\n' + error.message; });
  return {child, log: () => log};
}

async function until(url, service) {
  for (let i = 0; i < 75; i++) {
    if (service.child.exitCode !== null) throw new Error(service.log());
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(700)});
      if (response.ok) return response;
    } catch {
      // The HTTP listener is still starting.
    }
    await delay(400);
  }
  throw new Error('Timed out waiting for ' + url + '\n' + service.log());
}

function call(realm, name, args, signer, reject = false) {
  return key(['maketx', 'call', '-home', home, '-remote', rpc, '-chainid', chain,
    '-insecure-password-stdin', '-gas-fee', '200000ugnot', '-gas-wanted', '20000000',
    '-pkgpath', realm, '-func', name, ...args.flatMap(value => ['-args', String(value)]), signer],
  password + '\n', reject);
}

try {
  for (const name of ['noor', 'sam']) {
    key(['add', '-home', home, '-nobackup', '-insecure-password-stdin', name],
      password + '\n' + password + '\n');
  }
  const node = launch(bin('gnodev'), ['local', '-home', home, '-chain-id', chain, '-no-watch', '-no-examples',
    '-node-rpc-listener', '127.0.0.1:26757', '-web-listener', '127.0.0.1:8899',
    './chain/dataset', './chain/model'], {...process.env, GNOHOME: home});
  await until(gnoweb, node);
  const status = await (await until(rpc + '/status', node)).json();
  assert.equal(status.result.node_info.network, chain);
  const client = new GnoClient({rpc, chain, datasetRealm, modelRealm});
  await client.graph().then(graph => assert.deepEqual(graph.datasets, [])).catch(error => { throw new Error(node.log(), {cause: error}); });

  const transactions = [];
  function record(label, realm, name, args, signer) {
    const receipt = call(realm, name, args, signer);
    transactions.push({label, receipt});
  }

  record('Publish v1', datasetRealm, 'Publish', ['rainfall', 0, '12,18,30'], 'noor');
  record('Create baseline', modelRealm, 'Create', ['rainfall-mean', 'rainfall', 'mean'], 'sam');
  record('Record baseline v1', modelRealm, 'Record', ['rainfall-mean', 0], 'sam');
  assert.match(call(datasetRealm, 'Publish', ['rainfall', 1, '1'], 'sam', true), /publisher or expected version/);
  assert.match(call(datasetRealm, 'Publish', ['rainfall', 0, '1'], 'noor', true), /publisher or expected version/);
  assert.match(call(datasetRealm, 'Publish', ['rainfall', 1, '1000001'], 'noor', true), /invalid observation/);
  const originalHeight = await client.status();
  record('Publish v2', datasetRealm, 'Publish', ['rainfall', 1, '24,36,48'], 'noor');
  const historical = await client.revision('rainfall', 1, originalHeight);
  assert.deepEqual(historical.values, [12, 18, 30]);
  record('Record latest v2', modelRealm, 'Record', ['rainfall-mean', 0], 'sam');
  record('Fork baseline', modelRealm, 'Fork', ['rainfall-peak', 'rainfall-mean', 'peak'], 'noor');
  record('Record peak v2', modelRealm, 'Record', ['rainfall-peak', 2], 'noor');
  record('Reproduce baseline v1', modelRealm, 'Reproduce', [1], 'sam');
  assert.match(transactions.at(-1).receipt, /20000[\s\S]*true/);

  const server = launch(process.execPath, ['app/server.mjs'], {...process.env,
    PORT: '4193', LIVINGGRAPH_RPC_URL: rpc, LIVINGGRAPH_CHAIN_ID: chain, LIVINGGRAPH_GNOWEB_URL: gnoweb});
  const shell = await until(explorer, server);
  assert.match(await shell.text(), /Follow the work/);
  const response = await fetch(explorer + '/api/graph');
  assert.equal(response.status, 200, await response.clone().text());
  const graph = await response.json();
  assert.equal(graph.datasets[0].latest, 2);
  assert.notEqual(graph.datasets[0].owner, graph.models[0].owner);
  assert.equal(graph.models[1].parent, 'rainfall-mean');
  assert.deepEqual(graph.runs.map(({version, milli}) => [version, milli]), [[2, 48000], [2, 36000], [1, 20000]]);
  const revision = await fetch(explorer + '/api/revision?id=rainfall&version=1&height=' + graph.height);
  assert.deepEqual(await revision.json(), {id: 'rainfall', version: 1, values: [12, 18, 30]});
  const invalid = await fetch(explorer + '/api/revision?version=1&height=' + graph.height);
  assert.equal(invalid.status, 400);
  const native = await fetch(gnoweb + '/r/livinggraph/model');
  assert.equal(native.status, 200);
  assert.match(await native.text(), /LivingGraph models/);
  const browser = process.env.LIVINGGRAPH_BROWSER_EXECUTABLE ?
    await (await import('./browser-proof.mjs')).checkBrowser(explorer) : undefined;
  console.log(JSON.stringify({chain, transactions, graph, browser, rejected: ['foreign publisher', 'stale version', 'out-of-range observation']}, null, 2));
} finally {
  for (const child of children) child.kill();
  if (path.dirname(home) === temp && path.basename(home).startsWith('livinggraph-proof-')) {
    await rm(home, {recursive: true, force: true, maxRetries: 3});
  }
}
