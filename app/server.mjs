import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {GnoClient, datasetID, integer, objectID} from '../sdk/client.mjs';
import {transactionID} from '../sdk/transaction-id.mjs';

const datasetRealm = process.env.LIVINGGRAPH_DATASET_REALM ?? 'gno.land/r/livinggraph/dataset';
const modelRealm = process.env.LIVINGGRAPH_MODEL_REALM ?? 'gno.land/r/livinggraph/model';
const gnoweb = new URL(process.env.LIVINGGRAPH_GNOWEB_URL ?? 'http://127.0.0.1:8888');
if (!['http:', 'https:'].includes(gnoweb.protocol) || gnoweb.username || gnoweb.password) {
  throw new Error('Set a public HTTP or HTTPS Gnoweb URL.');
}
const client = new GnoClient({
  datasetRealm, modelRealm,
  rpc: process.env.LIVINGGRAPH_RPC_URL ?? 'http://127.0.0.1:26657',
  chain: process.env.LIVINGGRAPH_CHAIN_ID ?? 'dev',
});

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

createServer(async (req, res) => {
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
      modelURL: new URL(modelRealm.slice(8), gnoweb), realms: {dataset: datasetRealm, model: modelRealm}});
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
    try {
      return json(res, 200, await client.transaction(hash));
    } catch {
      return json(res, 503, {error: 'Could not verify this transaction with the configured Gno node.'});
    }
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
}).listen(integer(process.env.PORT ?? '4173', 1, 65535), process.env.HOST ?? '127.0.0.1', () => {
  console.info('LivingGraph explorer is listening on port %s.', process.env.PORT ?? '4173');
});
