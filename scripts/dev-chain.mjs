// Start a persistent local Gno chain for frontend development, deploy the three LivingGraph realms and two
// contributor realms, seed the reference story (official BLS data, scripts/story.mjs) with three disposable signers,
// check every result, and serve the read API with the evidence index.
//
//   GNO_BIN=/path/to/gno/binaries node scripts/dev-chain.mjs
//
// Everything is development data on chain "dev". Keys are random and live in a temporary directory.
// Stop with Ctrl+C; the chain is discarded.
import assert from 'node:assert/strict';
import {execFile, spawn, spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdir, mkdtemp, realpath, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {expected, roles, steps} from './story.mjs';

const chain = process.env.LIVINGGRAPH_DEV_CHAIN ?? 'dev';
const rpcPort = Number(process.env.LIVINGGRAPH_DEV_RPC_PORT ?? 26657);
const webPort = Number(process.env.LIVINGGRAPH_DEV_GNOWEB_PORT ?? 8888);
const appPort = Number(process.env.LIVINGGRAPH_DEV_APP_PORT ?? 4173);
const rpc = `http://127.0.0.1:${rpcPort}`;
const home = await mkdtemp(path.join(await realpath(tmpdir()), 'livinggraph-dev-'));
const keys = path.join(home, 'keybase');
const password = randomBytes(24).toString('hex');
const children = [];

const bin = name => process.env.GNO_BIN ? path.join(process.env.GNO_BIN, name + (process.platform === 'win32' ? '.exe' : '')) : name;

function key(args, input = '', reject = false) {
  return new Promise((resolve, fail) => {
    const child = execFile(bin('gnokey'), args, {encoding: 'utf8', timeout: 60000, windowsHide: true}, (error, stdout, stderr) => {
      const output = (stdout + '\n' + stderr).trim();
      if (reject) return error ? resolve(output) : fail(new Error('An expected rejection succeeded.'));
      return error ? fail(new Error(output)) : resolve(output);
    });
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

function launch(command, args, env, cwd, name) {
  const child = spawn(command, args, {env, cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
  children.push(child);
  const prefix = `[${name}] `;
  child.stdout.on('data', chunk => process.env.LIVINGGRAPH_DEV_VERBOSE && process.stdout.write(prefix + chunk));
  child.stderr.on('data', chunk => process.env.LIVINGGRAPH_DEV_VERBOSE && process.stderr.write(prefix + chunk));
  child.on('exit', code => { console.error(`${name} exited with ${code}`); shutdown(1); });
  return child;
}

async function until(url, ready) {
  for (let i = 0; i < 150; i++) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(800)});
      if (await ready(response)) return;
    } catch {}
    await delay(400);
  }
  throw new Error('Timed out waiting for ' + url);
}

const call = (realm, func, args, signer, reject = false) => key(['maketx', 'call', '-home', keys, '-remote', rpc, '-chainid', chain,
  '-insecure-password-stdin', '-gas-fee', '200000ugnot', '-gas-wanted', '50000000',
  '-pkgpath', realm, '-func', func, ...args.flatMap(v => ['-args', String(v)]), signer], password + '\n', reject);

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exit(code);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

await mkdir(keys);
const addresses = {};
for (const name of roles) {
  await key(['add', '-home', keys, '-nobackup', '-insecure-password-stdin', name], password + '\n' + password + '\n');
}
for (const line of (await key(['list', '-home', keys])).split('\n')) {
  const name = line.match(new RegExp(`\\b(${roles.join('|')})\\b`))?.[1];
  const address = line.match(/\bg1[023456789acdefghjklmnpqrstuvwxyz]{38}\b/)?.[0];
  if (name && address) addresses[name] = address;
}
assert.ok(roles.every(role => addresses[role]), 'Signer addresses not found.');

const workspace = path.join(home, 'node-workspace');
await mkdir(workspace);
await writeFile(path.join(workspace, 'gnowork.toml'), '# No genesis application packages.\n');
launch(bin('gnodev'), ['staging', '-home', keys, '-chain-id', chain, '-no-watch', '-no-examples',
  '-node-rpc-listener', `127.0.0.1:${rpcPort}`, '-web-listener', `127.0.0.1:${webPort}`], {...process.env, GNOHOME: keys}, workspace, 'gnodev');
await until(rpc + '/status', async r => r.ok && Number((await r.json()).result?.sync_info?.latest_block_height) > 0);
console.log(`gnodev is serving ${chain} at ${rpc}`);

const staging = path.join(home, 'staged-realms');
const staged = spawnSync(process.execPath, ['scripts/stage-realms.mjs', 'livinggraph', staging], {encoding: 'utf8', windowsHide: true});
assert.equal(staged.status, 0, staged.stderr);
const packages = JSON.parse(staged.stdout);
const [datasetRealm, modelRealm, computeRealm] = packages.map(p => p.path);
const startHeight = Number((await (await fetch(rpc + '/status')).json()).result.sync_info.latest_block_height) + 1;
const addpkg = (entry, signer) => key(['maketx', 'addpkg', '-home', keys, '-remote', rpc, '-chainid', chain, '-insecure-password-stdin',
  '-gas-fee', '200000ugnot', '-gas-wanted', '50000000', '-pkgpath', entry.path, '-pkgdir', entry.directory, signer], password + '\n');
for (const entry of packages) {
  await addpkg(entry, 'steward');
  console.log('Deployed', entry.path);
}

// The reference story: official BLS data, its benchmark revision, and three independent contributors.
const realms = {dataset: datasetRealm, model: modelRealm, compute: computeRealm};
for (const step of steps) {
  if (step.deploy) {
    const output = path.join(home, 'staged-' + step.deploy);
    const result = spawnSync(process.execPath, ['scripts/stage-realms.mjs', '--contrib', 'livinggraph', addresses[step.signer], step.deploy, output],
      {encoding: 'utf8', windowsHide: true});
    assert.equal(result.status, 0, result.stderr);
    const [entry] = JSON.parse(result.stdout);
    await addpkg(entry, step.signer);
    realms[step.deploy] = entry.path;
  } else {
    await call(realms[step.realm], step.func, step.args, step.signer);
  }
  console.log('✓', step.label);
}
// One refused write, so receipts have a real failure to show: the author is not the dataset's steward.
await call(datasetRealm, 'Publish', ['us-payrolls-2025', 2, '1'], 'author', true);

const env = {...process.env, LIVINGGRAPH_RPC_URL: rpc, LIVINGGRAPH_CHAIN_ID: chain, LIVINGGRAPH_DATASET_REALM: datasetRealm,
  LIVINGGRAPH_MODEL_REALM: modelRealm, LIVINGGRAPH_COMPUTE_REALM: computeRealm, LIVINGGRAPH_GNOWEB_URL: `http://127.0.0.1:${webPort}`,
  LIVINGGRAPH_INDEX_DB: path.join(home, 'evidence.sqlite'), LIVINGGRAPH_INDEX_START_HEIGHT: String(startHeight), PORT: String(appPort)};
launch(process.execPath, ['app/server.mjs'], env, process.cwd(), 'read-service');
await until(`http://127.0.0.1:${appPort}/healthz`, async r => r.ok);

// Check every result of the story against the values computed from the BLS extract.
const read = async route => (await fetch(`http://127.0.0.1:${appPort}${route}`)).json();
const graph = await read('/api/graph');
for (const want of expected.modelRuns) {
  const run = graph.runs.find(r => r.id === want.id);
  assert.deepEqual([run?.model, run?.version, run?.milli], [want.model, want.version, want.milli], `model run ${want.id}`);
  assert.equal((await read('/api/replay?id=' + want.id)).matches, true, `replay of model run ${want.id}`);
}
for (const want of expected.computeRuns) {
  const {item} = await read('/api/compute?kind=run&id=' + want.id);
  assert.deepEqual([item?.method, item?.milli], [want.method, want.milli], `compute run ${want.id}`);
  assert.equal(item.realm, want.byRealm ? realms[want.byRealm] : null, `runner realm of compute run ${want.id}`);
  assert.equal((await read('/api/compute?kind=replay&id=' + want.id)).item?.matches, true, `replay of compute run ${want.id}`);
}
const drift = await read('/api/compute?kind=drift&id=' + expected.drift.method);
assert.deepEqual([drift.milli, drift.current], [expected.drift.milli, expected.drift.current], 'drift');
console.log('✓ Every recorded result, replay and drift matches the BLS extract');
console.log(`\nRead service: http://127.0.0.1:${appPort}  (index from block ${startHeight})`);
console.log(`Gnoweb:       http://127.0.0.1:${webPort}`);
console.log('Signers (development only):', JSON.stringify(addresses));
console.log('Contributor realms:', JSON.stringify({iqr: realms.iqr, report: realms.report}));
console.log('LIVINGGRAPH_DEV_READY');
