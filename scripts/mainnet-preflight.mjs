import assert from 'node:assert/strict';
import {GnoClient} from '../sdk/client.mjs';

const namespace = process.argv[2];
assert(namespace && /^(g1[023456789acdefghjklmnpqrstuvwxyz]{38}|[a-z][a-z0-9_]{0,39})$/.test(namespace),
  'Pass the public destination namespace or signer address.');
const datasetRealm = 'gno.land/r/' + namespace + '/dataset';
const modelRealm = 'gno.land/r/' + namespace + '/model';

const client = new GnoClient({
  rpc: process.env.LIVINGGRAPH_MAINNET_RPC_URL ?? 'https://rpc.gno.land:443',
  chain: 'gnoland-1', datasetRealm, modelRealm,
});
const height = await client.status();
const realms = await Promise.all([datasetRealm, modelRealm].map(async realm => {
  const result = await client.request('abci_query', {
    path: 'vm/qfile', data: Buffer.from(realm).toString('base64'), height: String(height), prove: false,
  });
  const base = result.response?.ResponseBase;
  const error = base?.Error?.['@type'];
  const sourceReadable = !error && typeof base?.Data === 'string';
  return {realm, sourceReadable, response: error ?? (sourceReadable ? 'source returned' : 'unknown')};
}));
console.log(JSON.stringify({chain: client.chain, height, realms,
  nextCheck: 'Confirm account authority, funding, activation and package state before signing.'}, null, 2));
