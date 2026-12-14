import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {GnoClient, datasetID, integer, objectID} from '../sdk/client.mjs';
import {computeDrift, computeOperators, computeRead} from '../sdk/compute.mjs';
import {proofInput} from '../sdk/evidence.mjs';
import {hostedConfig} from '../sdk/hosting.mjs';
import {serviceMetrics} from '../sdk/service-metrics.mjs';
import {metricsAuthorized} from '../sdk/hosting.mjs';
import {transactionID} from '../sdk/transaction-id.mjs';

const datasetRealm = process.env.LIVINGGRAPH_DATASET_REALM ?? 'gno.land/r/livinggraph/dataset';
const modelRealm = process.env.LIVINGGRAPH_MODEL_REALM ?? 'gno.land/r/livinggraph/model';
const computeRealm = process.env.LIVINGGRAPH_COMPUTE_REALM;
const gnoweb = new URL(process.env.LIVINGGRAPH_GNOWEB_URL ?? 'http://127.0.0.1:8888');
if (!['http:', 'https:'].includes(gnoweb.protocol) || gnoweb.username || gnoweb.password) {
  throw new Error('Set a public HTTP or HTTPS Gnoweb URL.');
}
const hosted = process.env.LIVINGGRAPH_HOSTED === '1';
const configuration = hosted ? await hostedConfig() : null;
const client = configuration?.client ?? new GnoClient({
  datasetRealm, modelRealm, computeRealm,
  rpc: process.env.LIVINGGRAPH_RPC_URL ?? 'http://127.0.0.1:26657',
  chain: process.env.LIVINGGRAPH_CHAIN_ID ?? 'dev',
  maxConcurrent: process.env.LIVINGGRAPH_RPC_CONCURRENCY,
  blockMaxBytes: process.env.LIVINGGRAPH_RPC_BLOCK_MAX_BYTES,
});
const indexFile = configuration?.file ?? process.env.LIVINGGRAPH_INDEX_DB;
const indexStart = process.env.LIVINGGRAPH_INDEX_START_HEIGHT;
const maxReadRequests = integer(process.env.LIVINGGRAPH_READ_CONCURRENCY ?? '32', 1, 256);
const maxIndexLag = integer(process.env.LIVINGGRAPH_READY_INDEX_LAG ?? '12', 0, 10000);
const maxCheckAge = integer(process.env.LIVINGGRAPH_READY_CHECK_SECONDS ?? '30', 5, 3600);
const listenPort = integer(process.env.PORT ?? '4173', 1, 65535);
if (Boolean(indexFile) !== Boolean(indexStart)) throw new Error('Set both LIVINGGRAPH_INDEX_DB and LIVINGGRAPH_INDEX_START_HEIGHT.');
const index = indexFile ? (await import('../sdk/index-store.mjs')).openIndex(indexFile, client,
  configuration?.startHeight ?? integer(indexStart, 1)) : null;
let syncError = false;
let syncErrors = 0;
let syncing = false;
let stopping = false;
// While the index is behind the head, scan the next window right away (one request at a time) instead of
// waiting for the 5-second timer, so a fresh or restored index catches up in minutes rather than hours.
async function syncIndex() {
  if (syncing) return;
  syncing = true;
  let behind = false;
  try {
    const state = await index.sync(19);
    behind = state.lag > 0;
    syncError = false;
  } catch (error) {
    syncErrors++;
    if (!syncError) console.error('LivingGraph index could not advance:', error.message);
    syncError = true;
  } finally {
    syncing = false;
    if (behind && !stopping) setTimeout(syncIndex, 50);
  }
}
const indexTimer = index ? setInterval(syncIndex, 5000) : null;
if (index) void syncIndex();

let inFlight = 0;
let overloads = 0;
const metrics = hosted ? serviceMetrics() : null;
const metricsToken = process.env.LIVINGGRAPH_METRICS_TOKEN ?? '';

const assets = new Map([
  ['/', ['public/index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['public/styles.css', 'text/css; charset=utf-8']],
  ['/story.mjs', ['public/story.mjs', 'text/javascript; charset=utf-8']],
  ['/fonts/space-grotesk.woff2', ['public/fonts/space-grotesk.woff2', 'font/woff2']],
  ['/fonts/instrument-serif-italic.woff2', ['public/fonts/instrument-serif-italic.woff2', 'font/woff2']],
  ['/explorer.mjs', ['public/explorer.mjs', 'text/javascript; charset=utf-8']],
  ['/wallet.mjs', ['public/wallet.mjs', 'text/javascript; charset=utf-8']],
  ['/contribute.mjs', ['public/contribute.mjs', 'text/javascript; charset=utf-8']],
  ['/transactions.mjs', ['public/transactions.mjs', 'text/javascript; charset=utf-8']],
  ['/read.mjs', ['public/read.mjs', 'text/javascript; charset=utf-8']],
  ['/sdk/transaction-id.mjs', ['../sdk/transaction-id.mjs', 'text/javascript; charset=utf-8']],
  ['/favicon.png', ['public/favicon.png', 'image/png']],
]);

function json(res, status, value) {
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'});
  res.end(JSON.stringify(value));
}

const server = createServer({headersTimeout: 10000, requestTimeout: 15000, connectionsCheckingInterval: 1000}, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return json(res, 405, {error: 'Use GET to read LivingGraph.'});
  }
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return json(res, 400, {error: 'Invalid request URL.'});
  }
  if (metrics && url.pathname === '/metrics') {
    if (!metricsAuthorized(req.headers.authorization, metricsToken)) return json(res, 404, {error: 'Not found.'});
    let payload;
    try { payload = metrics.render({inFlight, overloads, syncErrors, index: index.status()}); }
    catch { return json(res, 503, {error: 'The metrics snapshot is unavailable.'}); }
    res.writeHead(200, {'Content-Type': 'text/plain; version=0.0.4; charset=utf-8'});
    return res.end(payload);
  }
  metrics?.observe(res);
  const asset = assets.get(url.pathname);
  if (asset) {
    try {
      const content = await readFile(new URL(asset[0], import.meta.url));
      res.writeHead(200, {'Content-Type': asset[1]});
      return res.end(content);
    } catch {
      return json(res, 500, {error: 'The application asset is unavailable.'});
    }
  }
  if (url.pathname === '/api/config') {
    return json(res, 200, {chain: client.chain, datasetURL: new URL(datasetRealm.slice(8), gnoweb),
      modelURL: new URL(modelRealm.slice(8), gnoweb), realms: {dataset: datasetRealm, model: modelRealm},
      ...(computeRealm ? {compute: {realm: computeRealm, url: new URL(computeRealm.slice(8), gnoweb)}} : {})});
  }
  if (url.pathname === '/healthz') return json(res, 200, {status: 'alive'});
  if (inFlight >= maxReadRequests) {
    overloads++;
    res.setHeader('Retry-After', '2');
    return json(res, 503, {error: 'The read service is busy. Try again shortly.'});
  }
  inFlight++;
  // Keep a slot until upstream work finishes, even if the requesting client disconnects.
  try {
    return await readAPI(url, res);
  } catch (error) {
    console.error('LivingGraph read failed:', error.message);
    if (!res.headersSent) json(res, 503, {error: 'The read service could not complete this request.'});
    else res.destroy();
  } finally {
    inFlight--;
  }
});

async function readAPI(url, res) {
  if (url.pathname === '/readyz') {
    try {
      const [{height}] = await Promise.all([client.graph(), computeRealm ? computeRead(client, 'methods', 0) : null]);
      const state = index?.status() ?? {state: 'disabled'};
      const ready = hosted ? ['current', 'catching-up'].includes(state.state) && state.indexedThrough >= state.startHeight &&
        height - state.indexedThrough <= maxIndexLag && Date.now() - Date.parse(state.checkedAt) <= maxCheckAge * 1000 :
        ['current', 'disabled'].includes(state.state);
      return json(res, ready ? 200 : 503, {status: ready ? 'ready' : 'index-not-current', chain: client.chain, height, index: state});
    } catch {
      return json(res, 503, {status: 'realms-unavailable', chain: client.chain, index: index?.status() ?? {state: 'disabled'}});
    }
  }
  if (url.pathname === '/api/index/status') return json(res, 200, index?.status() ?? {state: 'disabled'});
  if (url.pathname === '/api/dataset-manifest') {
    let id, version;
    try {
      id = datasetID(url.searchParams.get('id'));
      version = integer(url.searchParams.get('version'), 1);
    } catch { return json(res, 400, {error: 'Pass a dataset ID and an exact positive version.'}); }
    const object = await client.object('dataset', id);
    if (!object || version > object.item.latest) return json(res, 404, {error: 'The dataset revision does not exist.'});
    const [revision, documentation] = await Promise.all([client.revision(id, version, object.height),
      client.revisionMetadata(id, version, object.height)]);
    return json(res, 200, {schema: 'livinggraph/dataset-manifest/1', chain: client.chain, owner: object.item.owner,
      input: proofInput(client, {...revision, documentation})});
  }
  if (url.pathname === '/api/compute') {
    if (!computeRealm) return json(res, 503, {error: 'The compute realm is not configured.'});
    const kind = url.searchParams.get('kind') ?? 'methods';
    let id;
    try {
      if (kind === 'methods' || kind === 'operators') id = integer(url.searchParams.get('offset') ?? '0', 0);
      else if (kind === 'method' || kind === 'drift') id = datasetID(url.searchParams.get('id'));
      else if (['run', 'replay'].includes(kind)) id = integer(url.searchParams.get('id'), 1);
      else throw new Error('Unknown compute kind.');
    } catch {
      return json(res, 400, {error: 'Use kind=methods or operators with an optional offset, or kind=method, drift, run or replay with an ID.'});
    }
    if (kind === 'operators') return json(res, 200, await computeOperators(client, id));
    if (kind === 'drift') {
      const drift = await computeDrift(client, id);
      return drift ? json(res, 200, drift) : json(res, 404, {error: 'Drift is unavailable for this method on the configured realms.'});
    }
    const result = await computeRead(client, kind, id);
    if (!result.item) return json(res, 404, {error: 'The compute record does not exist.'});
    return json(res, 200, result);
  }
  if (url.pathname === '/api/discovery' || url.pathname === '/api/run-proof') {
    if (!index) return json(res, 503, {error: 'The evidence index is not configured.'});
    const state = index.status();
    if (state.indexedThrough < state.startHeight) return json(res, 503, {error: 'The evidence index has not scanned its first block.', index: state});
    if (url.pathname === '/api/run-proof') {
      let id;
      const kind = url.searchParams.get('kind') ?? 'run';
      try {
        if (!['run', 'compute-run'].includes(kind)) throw new Error('Unknown proof kind.');
        id = objectID('run', url.searchParams.get('id'));
      } catch { return json(res, 400, {error: 'Use a positive run ID and kind=run or compute-run.'}); }
      const proof = index.proof(id, kind);
      if (!proof) return json(res, state.state === 'current' ? 404 : 503, {error: 'This run is outside current indexed evidence.', index: state});
      if (url.searchParams.get('download') === '1') res.setHeader('Content-Disposition', `attachment; filename="livinggraph-${kind}-${id}.json"`);
      return json(res, 200, proof);
    }
    let query;
    try {
      const kind = url.searchParams.get('kind') ?? '';
      const owner = url.searchParams.get('owner') ?? '';
      const prefix = (url.searchParams.get('q') ?? '').toLowerCase();
      if ((kind && !['dataset', 'model', 'run', 'compute-method', 'compute-run', 'compute-operator'].includes(kind)) || (owner && !/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(owner)) ||
          !/^[a-z0-9-]{0,40}$/.test(prefix)) throw new Error('Invalid filter.');
      query = {kind, owner, prefix, before: integer(url.searchParams.get('before') ?? Number.MAX_SAFE_INTEGER, 1),
        limit: integer(url.searchParams.get('limit') ?? '20', 1, 50)};
    } catch {
      return json(res, 400, {error: 'Check discovery kind, owner, ID prefix, page cursor and limit.'});
    }
    return json(res, 200, index.search(query));
  }
  if (url.pathname === '/api/signing') {
    try {
      const {chain, realms} = await client.graph();
      return json(res, 200, {chain, realms});
    } catch {
      return json(res, 503, {error: 'Signing requires both realms to be readable on the configured chain.'});
    }
  }
  if (url.pathname === '/api/transaction') {
    let hash;
    try {
      hash = transactionID(url.searchParams.get('hash')).hex;
    } catch (error) {
      return json(res, 400, {error: error.message});
    }
    let receipt;
    try { receipt = await client.transaction(hash); } catch { /* A matching archived receipt can still be read. */ }
    if (receipt && receipt.status !== 'not-found') return json(res, 200, receipt);
    const cached = index?.receipt(hash);
    if (cached) return json(res, 200, {...cached, source: 'saved-index', index: index.status()});
    if (receipt) return json(res, 200, receipt);
    return json(res, 503, {error: 'Could not verify this transaction with the configured Gno node.'});
  }
  if (url.pathname === '/api/graph') {
    try {
      return json(res, 200, await client.graph());
    } catch {
      return json(res, 503, {error: 'Could not read both LivingGraph realms. Check the configured chain, RPC and realm paths.'});
    }
  }
  if (url.pathname === '/api/collection') {
    const kind = url.searchParams.get('kind');
    let offset, ceiling;
    try {
      if (!['dataset', 'model', 'run'].includes(kind)) throw new Error('Unknown collection.');
      offset = integer(url.searchParams.get('offset') ?? '0', 0);
      ceiling = integer(url.searchParams.get('ceiling') ?? '0', offset);
    } catch {
      return json(res, 400, {error: 'Use kind=dataset, model or run, a nonnegative offset, and the initial page ceiling for continuation.'});
    }
    try {
      return json(res, 200, await client.collection(kind, offset, ceiling));
    } catch {
      return json(res, 503, {error: 'The requested collection page is unavailable on this node.'});
    }
  }
  if (url.pathname === '/api/object' || url.pathname === '/api/replay') {
    const replay = url.pathname === '/api/replay';
    const kind = replay ? 'run' : url.searchParams.get('kind');
    let id;
    try {
      id = objectID(kind, url.searchParams.get('id'));
    } catch {
      return json(res, 400, {error: 'A valid contribution type and identifier are required.'});
    }
    try {
      const result = await (replay ? client.replay(id) : client.object(kind, id));
      if (result === null) return json(res, 404, {error: 'This contribution does not exist on the configured chain.'});
      return json(res, 200, result);
    } catch {
      return json(res, 503, {error: replay ? 'The Gno realm could not reproduce the run.' : 'Could not read this contribution from Gno.'});
    }
  }
  if (url.pathname === '/api/drift') {
    let id;
    try { id = objectID('run', url.searchParams.get('id')); } catch { return json(res, 400, {error: 'Pass a positive run ID.'}); }
    try {
      const drift = await client.drift(id);
      return drift ? json(res, 200, {...drift, chain: client.chain}) : json(res, 404, {error: 'Drift is unavailable for this run on the configured realms.'});
    } catch {
      return json(res, 503, {error: 'The Gno realm could not compute drift for this run.'});
    }
  }
  if (url.pathname === '/api/revision') {
    let args;
    try {
      args = [datasetID(url.searchParams.get('id')), integer(url.searchParams.get('version'), 1),
        integer(url.searchParams.get('height'), 1)];
    } catch {
      return json(res, 400, {error: 'An exact dataset ID, positive version and block height are required.'});
    }
    try {
      return json(res, 200, await client.revision(...args));
    } catch {
      return json(res, 503, {error: 'The pinned dataset revision is unavailable on this node.'});
    }
  }
  return json(res, 404, {error: 'Page unavailable.'});
}
server.listen(listenPort, process.env.HOST ?? '127.0.0.1', () => {
  console.info('LivingGraph explorer is listening on port %s.', listenPort);
  const host = process.env.HOST ?? '127.0.0.1';
  if (metrics && !metricsToken && !['127.0.0.1', '::1', 'localhost'].includes(host))
    console.warn('Metrics are served without a token on %s. Set LIVINGGRAPH_METRICS_TOKEN before exposing this port.', host);
});
function shutdown() {
  stopping = true;
  if (indexTimer) clearInterval(indexTimer);
  server.close(async () => { await index?.close(); });
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
