// Start a persistent local Gno chain for frontend development, deploy the three LivingGraph realms,
// seed the reference story with two disposable signers, and serve the read API with the evidence index.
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
  '-insecure-password-stdin', '-gas-fee', '200000ugnot', '-gas-wanted', '20000000',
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
for (const name of ['noor', 'sam', 'paz']) {
  await key(['add', '-home', keys, '-nobackup', '-insecure-password-stdin', name], password + '\n' + password + '\n');
}
for (const line of (await key(['list', '-home', keys])).split('\n')) {
  const name = line.match(/\b(noor|sam|paz)\b/)?.[1];
  const address = line.match(/\bg1[023456789acdefghjklmnpqrstuvwxyz]{38}\b/)?.[0];
  if (name && address) addresses[name] = address;
}
assert.ok(addresses.noor && addresses.sam && addresses.paz, 'Signer addresses not found.');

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
for (const entry of packages) {
  await key(['maketx', 'addpkg', '-home', keys, '-remote', rpc, '-chainid', chain, '-insecure-password-stdin',
    '-gas-fee', '200000ugnot', '-gas-wanted', '20000000', '-pkgpath', entry.path, '-pkgdir', entry.directory, 'noor'], password + '\n');
  console.log('Deployed', entry.path);
}

// The reference story from the design spec: Noor publishes, Sam computes, Paz forks.
const steps = [
  ['Noor publishes rainfall v1', datasetRealm, 'PublishDocumented', ['rainfall', 0, '12,18,30', 'mm', 'https://example.invalid/rainfall', 'CC-BY-4.0'], 'noor'],
  ['Sam creates rainfall-mean', modelRealm, 'Create', ['rainfall-mean', 'rainfall', 'mean'], 'sam'],
  ['Sam records the mean on v1', modelRealm, 'Record', ['rainfall-mean', 0], 'sam'],
  ['Noor corrects rainfall to v2', datasetRealm, 'PublishDocumented', ['rainfall', 1, '24,36,48', 'mm', 'https://example.invalid/rainfall', 'CC-BY-4.0'], 'noor'],
  ['Sam records the mean on v2', modelRealm, 'Record', ['rainfall-mean', 0], 'sam'],
  ['Paz forks rainfall-peak', modelRealm, 'Fork', ['rainfall-peak', 'rainfall-mean', 'peak'], 'paz'],
  ['Paz records the peak on v2', modelRealm, 'Record', ['rainfall-peak', 2], 'paz'],
  ['Sam publishes initial-mean', computeRealm, 'Publish', ['initial-mean', 'rainfall', 1, 'mean'], 'sam'],
  ['Sam composes change-in-mean', computeRealm, 'Publish', ['change-in-mean', 'rainfall', 2, 'mean,@initial-mean,-'], 'sam'],
  ['Sam records change-in-mean', computeRealm, 'Record', ['change-in-mean'], 'sam'],
  ['Paz forks change-in-peak', computeRealm, 'Fork', ['change-in-peak', 'change-in-mean', 'peak,@initial-mean,-'], 'paz'],
  ['Paz records change-in-peak', computeRealm, 'Record', ['change-in-peak'], 'paz'],
  ['Noor publishes temperature', datasetRealm, 'PublishDocumented', ['temperature-c', 0, '5,10,-3,8', 'Cel', 'https://example.invalid/temperature', 'CC0-1.0'], 'noor'],
  ['Sam creates temperature-mean', modelRealm, 'Create', ['temperature-mean', 'temperature-c', 'mean'], 'sam'],
  ['Sam records temperature-mean', modelRealm, 'Record', ['temperature-mean', 1], 'sam'],
];
for (const [label, realm, func, args, signer] of steps) {
  await call(realm, func, args, signer);
  console.log('✓', label);
}
// One refused write, so receipts have a real failure to show.
await call(datasetRealm, 'Publish', ['rainfall', 1, '1'], 'sam', true);

const env = {...process.env, LIVINGGRAPH_RPC_URL: rpc, LIVINGGRAPH_CHAIN_ID: chain, LIVINGGRAPH_DATASET_REALM: datasetRealm,
  LIVINGGRAPH_MODEL_REALM: modelRealm, LIVINGGRAPH_COMPUTE_REALM: computeRealm, LIVINGGRAPH_GNOWEB_URL: `http://127.0.0.1:${webPort}`,
  LIVINGGRAPH_INDEX_DB: path.join(home, 'evidence.sqlite'), LIVINGGRAPH_INDEX_START_HEIGHT: String(startHeight), PORT: String(appPort)};
launch(process.execPath, ['app/server.mjs'], env, process.cwd(), 'read-service');
await until(`http://127.0.0.1:${appPort}/healthz`, async r => r.ok);
console.log(`\nRead service: http://127.0.0.1:${appPort}  (index from block ${startHeight})`);
console.log(`Gnoweb:       http://127.0.0.1:${webPort}`);
console.log('Signers (development only):', JSON.stringify(addresses));
console.log('LIVINGGRAPH_DEV_READY');
