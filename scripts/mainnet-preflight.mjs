import assert from 'node:assert/strict';
import {parseArgs} from 'node:util';
import {GnoClient} from '../sdk/client.mjs';
import {inspectDeployment} from '../sdk/deployment.mjs';

const {values, positionals} = parseArgs({allowPositionals: true, options: {
  staged: {type: 'string'}, 'require-active': {type: 'boolean'},
}});
const [namespace] = positionals;
assert(positionals.length === 1 && /^(g1[023456789acdefghjklmnpqrstuvwxyz]{38}|[a-z][a-z0-9_]{0,39})$/.test(namespace),
  'Pass the public destination namespace or signer address.');
assert(!values['require-active'] || values.staged, 'Pass --staged with --require-active to verify the deployed source.');
const datasetRealm = 'gno.land/r/' + namespace + '/dataset';
const modelRealm = 'gno.land/r/' + namespace + '/model';

const client = new GnoClient({
  rpc: process.env.LIVINGGRAPH_MAINNET_RPC_URL ?? 'https://rpc.gno.land:443',
  chain: 'gnoland-1', datasetRealm, modelRealm, computeRealm: 'gno.land/r/' + namespace + '/compute',
});
const report = await inspectDeployment(client, {staged: values.staged});
console.log(JSON.stringify({...report, nextCheck: report.verified ? 'Verify deployment receipts and execute the authorized wallet rehearsal.' :
  'Confirm account authority, funding, activation and package state before signing.'}, null, 2));
if (values['require-active'] && !report.verified) process.exitCode = 1;
