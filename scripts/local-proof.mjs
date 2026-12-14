import assert from 'node:assert/strict';
import {execFile, spawn, spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdir, mkdtemp, realpath, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {GnoClient, integer} from '../sdk/client.mjs';
import {inspectDeployment} from '../sdk/deployment.mjs';
import {transactionID} from '../sdk/transaction-id.mjs';

const chain = 'livinggraph-proof';
const port = (name, fallback) => integer(process.env[name] ?? fallback, 1024, 65535);
const rpcPort = port('LIVINGGRAPH_PROOF_RPC_PORT', '26757');
const webPort = port('LIVINGGRAPH_PROOF_GNOWEB_PORT', '8899');
const appPort = port('LIVINGGRAPH_PROOF_APP_PORT', '4193');
assert.equal(new Set([rpcPort, webPort, appPort]).size, 3, 'Proof ports must be distinct.');
const rpc = 'http://127.0.0.1:' + rpcPort;
const gnoweb = 'http://127.0.0.1:' + webPort;
const explorer = 'http://127.0.0.1:' + appPort;
const temp = await realpath(tmpdir());
const home = await mkdtemp(path.join(temp, 'livinggraph-proof-'));
const keys = path.join(home, 'keybase');
const password = randomBytes(24).toString('hex');
const children = [];

function bin(name) {
  if (!process.env.GNO_BIN) return name;
  return path.join(process.env.GNO_BIN, name + (process.platform === 'win32' ? '.exe' : ''));
}

async function key(args, input = '', reject = false) {
  const {error, output} = await new Promise(resolve => {
    const child = execFile(bin('gnokey'), args, {encoding: 'utf8', timeout: 60000, windowsHide: true},
      (error, stdout, stderr) => resolve({error, output: (stdout + '\n' + stderr).trim()}));
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
  if (error && !Number.isInteger(error.code)) throw new Error(`gnokey ${args.slice(0, 2).join(' ')} did not complete: ${error.message}\n${output}`);
  if (reject) assert.ok(error, 'The adversarial transaction unexpectedly succeeded.');
  else if (error) throw new Error(output);
  return output;
}

function launch(command, args, env = process.env, cwd = process.cwd()) {
  const child = spawn(command, args, {env, cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
  children.push(child);
  let log = '';
  child.stdout.on('data', chunk => { log = (log + chunk).slice(-20000); });
  child.stderr.on('data', chunk => { log = (log + chunk).slice(-20000); });
  child.on('error', error => { log += '\n' + error.message; });
  return {child, log: () => log};
}

async function until(url, service, ready = async response => response.ok) {
  for (let i = 0; i < 75; i++) {
    if (service.child.exitCode !== null) throw new Error(service.log());
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(700)});
      if (await ready(response)) return response;
    } catch {
      // The HTTP listener is still starting.
    }
    await delay(400);
  }
  throw new Error('Timed out waiting for ' + url + '\n' + service.log());
}

function call(realm, name, args, signer, reject = false, broadcastFailure = false) {
  return key(['maketx', 'call', '-home', keys, '-remote', rpc, '-chainid', chain,
    ...(broadcastFailure ? ['-simulate', 'skip'] : []),
    '-insecure-password-stdin', '-gas-fee', '200000ugnot', '-gas-wanted', '20000000',
    '-pkgpath', realm, '-func', name, ...args.flatMap(value => ['-args', String(value)]), signer],
  password + '\n', reject);
}

function hashFrom(receipt) {
  return transactionID(receipt.match(/^TX HASH:\s*(\S+)\s*$/m)?.[1]).hex;
}

try {
  await mkdir(keys);
  for (const name of ['noor', 'sam']) {
    await key(['add', '-home', keys, '-nobackup', '-insecure-password-stdin', name],
      password + '\n' + password + '\n');
  }
  const keyList = (await key(['list', '-home', keys])).split('\n');
  const signerLine = keyList.find(line => /\bnoor\b/.test(line));
  const signer = signerLine?.match(/\bg1[023456789acdefghjklmnpqrstuvwxyz]{38}\b/)?.[0];
  assert.ok(signer, 'The local deployer address was not found.');
  const samLine = keyList.find(line => /\bsam\b/.test(line));
  const samSigner = samLine?.match(/\bg1[023456789acdefghjklmnpqrstuvwxyz]{38}\b/)?.[0];
  assert.ok(samSigner, 'The second local signer address was not found.');
  const isolated = path.join(home, 'node-workspace');
  await mkdir(isolated);
  await writeFile(path.join(isolated, 'gnowork.toml'), '# No genesis application packages.\n');
  const node = launch(bin('gnodev'), ['staging', '-v', '-log-format', 'console', '-home', keys, '-chain-id', chain,
    '-no-watch', '-no-examples', '-node-rpc-listener', '127.0.0.1:' + rpcPort, '-web-listener', '127.0.0.1:' + webPort],
  {...process.env, GNOHOME: keys}, isolated);
  const statusResponse = await until(rpc + '/status', node, async response => {
    if (!response.ok) return false;
    const status = await response.clone().json();
    return status.result?.node_info?.network === chain && Number(status.result?.sync_info?.latest_block_height) > 0;
  });
  const status = await statusResponse.json();
  assert.equal(status.result.node_info.network, chain);
  const staging = path.join(home, 'staged-realms');
  const result = spawnSync(process.execPath, ['scripts/stage-realms.mjs', signer, staging],
    {encoding: 'utf8', timeout: 15000, windowsHide: true});
  assert.equal(result.status, 0, result.stderr || String(result.error));
  const [datasetPackage, modelPackage] = JSON.parse(result.stdout);
  const {path: datasetRealm} = datasetPackage;
  const {path: modelRealm} = modelPackage;
  const client = new GnoClient({rpc, chain, datasetRealm, modelRealm});

  const transactions = [];
  const beforeDeploy = await inspectDeployment(client, {staged: staging});
  assert.ok(!beforeDeploy.verified && beforeDeploy.realms.every(realm => !realm.sourceReadable && !realm.callable));
  for (const entry of [datasetPackage, modelPackage]) {
    const before = await client.request('abci_query', {path: 'vm/qfile', data: Buffer.from(entry.path).toString('base64'), height: '0', prove: false});
    assert.ok(before.response.ResponseBase.Error, node.log());
    const receipt = await key(['maketx', 'addpkg', '-home', keys, '-remote', rpc, '-chainid', chain,
      '-insecure-password-stdin', '-gas-fee', '200000ugnot', '-gas-wanted', '20000000',
      '-pkgpath', entry.path, '-pkgdir', entry.directory, 'noor'], password + '\n');
    transactions.push({label: 'Deploy ' + entry.path, receipt});
  }
  const deployed = await inspectDeployment(client, {staged: staging});
  assert.ok(deployed.verified, JSON.stringify(deployed));
  assert.deepEqual((await client.graph()).datasets, []);
  async function record(label, realm, name, args, signer) {
    const receipt = await call(realm, name, args, signer);
    transactions.push({label, receipt});
  }

  await record('Publish v1', datasetRealm, 'Publish', ['rainfall', 0, '12,18,30'], 'noor');
  await record('Create baseline', modelRealm, 'Create', ['rainfall-mean', 'rainfall', 'mean'], 'sam');
  await record('Record baseline v1', modelRealm, 'Record', ['rainfall-mean', 0], 'sam');
  const originalRuns = await client.collection('run');
  assert.equal(originalRuns.ceiling, 1);
  assert.match(await call(datasetRealm, 'Publish', ['rainfall', 1, '1'], 'sam', true), /publisher or expected version/);
  assert.match(await call(datasetRealm, 'Publish', ['rainfall', 0, '1'], 'noor', true), /publisher or expected version/);
  assert.match(await call(datasetRealm, 'Publish', ['rainfall', 1, '1000001'], 'noor', true), /invalid observation/);
  const originalHeight = await client.status();
  await record('Publish v2', datasetRealm, 'Publish', ['rainfall', 1, '24,36,48'], 'noor');
  const historical = await client.revision('rainfall', 1, originalHeight);
  assert.deepEqual(historical.values, [12, 18, 30]);
  await record('Record latest v2', modelRealm, 'Record', ['rainfall-mean', 0], 'sam');
  await record('Fork baseline', modelRealm, 'Fork', ['rainfall-peak', 'rainfall-mean', 'peak'], 'noor');
  await record('Record peak v2', modelRealm, 'Record', ['rainfall-peak', 2], 'noor');
  await record('Reproduce baseline v1', modelRealm, 'Reproduce', [1], 'sam');
  assert.match(transactions.at(-1).receipt, /20000[\s\S]*true/);

  const server = launch(process.execPath, ['app/server.mjs'], {...process.env,
    HOST: '127.0.0.1', PORT: String(appPort), LIVINGGRAPH_RPC_URL: rpc, LIVINGGRAPH_CHAIN_ID: chain, LIVINGGRAPH_GNOWEB_URL: gnoweb,
    LIVINGGRAPH_DATASET_REALM: datasetRealm, LIVINGGRAPH_MODEL_REALM: modelRealm});
  const shell = await until(explorer, server);
  assert.match(await shell.text(), /id="story-instrument"/);
  const response = await fetch(explorer + '/api/graph');
  assert.equal(response.status, 200, await response.clone().text());
  const graph = await response.json();
  assert.equal(graph.datasets[0].latest, 2);
  assert.notEqual(graph.datasets[0].owner, graph.models[0].owner);
  assert.equal(graph.models[1].parent, 'rainfall-mean');
  assert.deepEqual(graph.runs.map(({version, milli}) => [version, milli]), [[2, 48000], [2, 36000], [1, 20000]]);
  const object = await fetch(explorer + '/api/object?kind=run&id=1');
  assert.equal(object.status, 200);
  const entry = await object.json();
  assert.equal(entry.item.version, 1);
  assert.deepEqual(entry.related.map(({kind}) => kind), ['model', 'dataset']);
  const replayResponse = await fetch(explorer + '/api/replay?id=1');
  assert.equal(replayResponse.status, 200, await replayResponse.clone().text());
  const replay = await replayResponse.json();
  assert.deepEqual(replay, {id: 1, version: 1, milli: 20000, matches: true});
  const missing = await fetch(explorer + '/api/object?kind=run&id=200');
  assert.equal(missing.status, 404);
  const revision = await fetch(explorer + '/api/revision?id=rainfall&version=1&height=' + graph.height);
  assert.deepEqual(await revision.json(), {id: 'rainfall', version: 1, values: [12, 18, 30]});
  const invalid = await fetch(explorer + '/api/revision?version=1&height=' + graph.height);
  assert.equal(invalid.status, 400);
  const collection = await fetch(explorer + '/api/collection?kind=run&ceiling=' + originalRuns.ceiling);
  assert.equal(collection.status, 200, await collection.clone().text());
  const page = await collection.json();
  assert.equal(page.ceiling, originalRuns.ceiling);
  assert.equal(page.nextOffset, null);
  assert.deepEqual(page.items.map(item => item.id), [1]);
  assert.equal((await fetch(explorer + '/api/collection?kind=run&offset=20')).status, 400);
  assert.deepEqual((await client.collection('run')).items.map(item => item.id), [3, 2, 1]);
  assert.equal((await client.collection('dataset')).items[0].latest, 2);
  assert.equal((await client.collection('model')).items[1].parent, 'rainfall-mean');
  const native = await fetch(gnoweb + modelRealm.slice(8));
  assert.equal(native.status, 200);
  assert.match(await native.text(), /LivingGraph models/);
  const baselineHash = hashFrom(transactions.find(entry => entry.label === 'Record baseline v1').receipt);
  const lookup = hash => fetch(explorer + '/api/transaction?' + new URLSearchParams({hash}));
  const confirmedResponse = await lookup(baselineHash);
  assert.equal(confirmedResponse.status, 200, await confirmedResponse.clone().text());
  const confirmed = await confirmedResponse.json();
  assert.equal(confirmed.status, 'confirmed');
  assert.equal(confirmed.hash, baselineHash);
  assert.ok(confirmed.height > 0);
  assert.ok(confirmed.events.some(event => event.type === 'ExecutionRecorded' && event.run === '1' &&
    event.realm === modelRealm && event.version === '1'));
  const absent = await lookup('00'.repeat(32));
  assert.deepEqual(await absent.json(), {chain, hash: '00'.repeat(32), status: 'not-found'});
  assert.equal((await lookup('wrong')).status, 400);
  const failed = await call(datasetRealm, 'Publish', ['rainfall', 0, '1'], 'noor', true, true);
  const failureResponse = await lookup(hashFrom(failed));
  assert.equal(failureResponse.status, 200, await failureResponse.clone().text());
  const failure = await failureResponse.json();
  assert.equal(failure.status, 'failed');
  assert.equal(failure.failure, 'Check the dataset owner and expected current version.');
  assert.equal(failure.events.length, 0);

  const wallet = {chain, rpc, failureHash: failure.hash, realms: {dataset: datasetRealm, model: modelRealm},
    accounts: {noor: signer, sam: samSigner}, sign: async (request, actor) => {
      const message = request.messages[0];
      assert.equal(request.messages.length, 1);
      assert.deepEqual(request.networkInfo, {chainId: chain, rpcUrl: rpc});
      assert.equal(message.type, '/vm.m_call');
      const {func, caller, pkg_path: realm, args, send} = message.value;
      assert.equal(send, '');
      assert.equal(caller, actor === 'noor' ? signer : samSigner);
      assert.ok((realm === datasetRealm && func === 'Publish') ||
        (realm === modelRealm && ['Create', 'Fork', 'Record'].includes(func)));
      const receipt = await call(realm, func, args, actor);
      const hash = hashFrom(receipt);
      transactions.push({label: 'Browser wallet fixture · ' + func, receipt});
      return hash;
    }};
  const browser = process.env.LIVINGGRAPH_BROWSER_EXECUTABLE ?
    await (await import('./browser-proof.mjs')).checkBrowser(explorer, wallet) : undefined;
  await record('Publish dataset named list', datasetRealm, 'Publish', ['list', 0, '4,5,6'], 'noor');
  assert.deepEqual(await client.revision('list', 1, await client.status()), {id: 'list', version: 1, values: [4, 5, 6]});
  console.log(JSON.stringify({chain, transactions, graph, replay, tracking: {confirmed, failure}, browser,
    deploymentCheck: deployed, stablePage: {ceiling: page.ceiling, runs: page.items.map(item => item.id)},
    rejected: ['foreign publisher', 'stale version', 'out-of-range observation']}, null, 2));
} finally {
  for (const child of children) child.kill();
  if (path.dirname(home) === temp && path.basename(home).startsWith('livinggraph-proof-')) {
    await rm(home, {recursive: true, force: true, maxRetries: 3});
  }
}
