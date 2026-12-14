import {timingSafeEqual} from 'node:crypto';
import {stat} from 'node:fs/promises';
import path from 'node:path';
import {GnoClient, integer} from './client.mjs';
import {inspectDeployment} from './deployment.mjs';
import {committedBlock, committedHeaders} from './evidence.mjs';

const required = ['RPC_URL', 'CHAIN_ID', 'DATASET_REALM', 'MODEL_REALM', 'COMPUTE_REALM', 'GNOWEB_URL',
  'INDEX_DB', 'INDEX_START_HEIGHT'];

/** Metrics stay private: with a token set, only `Authorization: Bearer <token>` may read them. */
export function metricsAuthorized(header, token) {
  if (!token) return true;
  const expected = Buffer.from('Bearer ' + token);
  const given = Buffer.from(String(header ?? ''));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function hostedConfig(env = process.env) {
  const missing = required.map(name => `LIVINGGRAPH_${name}`).filter(name => !env[name]?.trim());
  if (missing.length) throw new Error(`Hosting requires explicit configuration for ${missing.join(', ')}.`);
  const {
    LIVINGGRAPH_RPC_URL: rpc, LIVINGGRAPH_CHAIN_ID: chain, LIVINGGRAPH_DATASET_REALM: datasetRealm,
    LIVINGGRAPH_MODEL_REALM: modelRealm, LIVINGGRAPH_COMPUTE_REALM: computeRealm, LIVINGGRAPH_GNOWEB_URL: gnowebURL,
    LIVINGGRAPH_INDEX_DB: file, LIVINGGRAPH_INDEX_START_HEIGHT: rawHeight,
  } = env;
  if (!path.isAbsolute(file)) throw new Error('The hosted index needs an absolute path on a persistent volume.');
  const directory = await stat(path.dirname(file)).catch(() => null);
  if (!directory?.isDirectory()) throw new Error('Create the hosted index directory before starting LivingGraph.');
  const gnoweb = new URL(gnowebURL);
  if (!['http:', 'https:'].includes(gnoweb.protocol) || gnoweb.username || gnoweb.password || gnoweb.search || gnoweb.hash) {
    throw new Error('Set a public HTTP or HTTPS Gnoweb base URL without credentials or query parameters.');
  }
  const client = new GnoClient({rpc, chain, datasetRealm, modelRealm, computeRealm,
    maxConcurrent: env.LIVINGGRAPH_RPC_CONCURRENCY, blockMaxBytes: env.LIVINGGRAPH_RPC_BLOCK_MAX_BYTES});
  return {client, gnoweb, file, startHeight: integer(rawHeight, 1)};
}

export async function preflightHosting({client, startHeight}, {staged} = {}) {
  const deployment = await inspectDeployment(client, {staged});
  if (deployment.height < startHeight) throw new Error('The index start height is above the RPC head.');
  if (!deployment.realms.every(realm => realm.sourceReadable && realm.callable) || (staged && !deployment.verified)) {
    throw new Error('The declared realms are unavailable or do not match the staged release.');
  }
  const [headers, block, results] = await Promise.all([
    committedHeaders(client, startHeight, startHeight), committedBlock(client, startHeight),
    client.request('block_results', {height: String(startHeight)}),
  ]);
  const deliveries = results.results?.deliver_tx ?? [];
  if (headers[0].hash !== block.hash || integer(results.height, 1) !== startHeight ||
      !Array.isArray(deliveries) || deliveries.length !== block.count) {
    throw new Error('The archive RPC did not return consistent start-block evidence.');
  }
  return {chain: client.chain, observedHeight: deployment.height, indexStartHeight: startHeight,
    startBlockHash: block.hash, realms: deployment.realms, stagedSourceVerified: deployment.verified};
}
