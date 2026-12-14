import {parseArgs} from 'node:util';
import {verifyProof} from '../sdk/evidence.mjs';

const {values, positionals: [origin, id, ...extra]} = parseArgs({allowPositionals: true,
  options: {kind: {type: 'string', default: 'run'}}});
if (!origin || !/^[1-9]\d*$/.test(id ?? '') || extra.length || !['run', 'compute-run'].includes(values.kind)) {
  throw new Error('Usage: node examples/inspect-run.mjs <origin> <run-id> [--kind compute-run]');
}
const base = new URL(origin);
if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) throw new Error('Use a public HTTP URL.');

async function read(route, params = {}) {
  const url = new URL(route, base);
  url.search = new URLSearchParams(params);
  const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error(`${route} returned ${response.status}. Check index status before retrying.`);
  return response.json();
}

const [config, proof] = await Promise.all([read('/api/config'), read('/api/run-proof', {kind: values.kind, id})]);
const checked = verifyProof(proof);
const realm = values.kind === 'compute-run' ? config.compute?.realm : config.realms.model;
if (checked.chain !== config.chain || checked.run !== Number(id) || proof.transaction.event.realm !== realm) {
  throw new Error('The proof does not match the requested chain, realm and run.');
}
const receipt = await read('/api/transaction', {hash: checked.hash});
if (receipt.chain !== checked.chain || receipt.hash !== checked.hash || receipt.status !== 'confirmed' ||
    receipt.height !== proof.transaction.height || receipt.index !== proof.transaction.index ||
    !receipt.events.some(event => event.realm === realm && event.type === proof.transaction.event.type &&
      event.index === proof.transaction.event.index && event.run === id)) throw new Error('Receipt and proof disagree.');
console.log(JSON.stringify({...checked, realm, block: receipt.height, receiptSource: receipt.source ?? 'rpc'}, null, 2));
