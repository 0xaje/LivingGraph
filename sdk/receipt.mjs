import {createHash} from 'node:crypto';
import {transactionID} from './transaction-id.mjs';

const eventFields = new Map([
  ['DatasetPublished', ['dataset', 'version']],
  ['ModelPublished', ['model', 'dataset', 'parent', 'algorithm']],
  ['ExecutionRecorded', ['run', 'model', 'version', 'milli']],
  ['ComputeMethodPublished', ['method', 'dataset', 'version', 'protocol']],
  ['ComputeExecutionRecorded', ['run', 'method', 'milli']],
]);
const knownFailures = new Map([
  ['publisher or expected version does not match', 'Check the dataset owner and expected current version.'],
  ['create requires a user and an unused model ID', 'Use a user account and an unused model ID.'],
  ['unknown dataset version', 'That dataset version does not exist.'],
  ['unknown dataset', 'That dataset ID does not exist.'],
  ['unknown model', 'That model ID does not exist.'],
  ['invalid observation', 'One of the observations is out of range or is not a whole number.'],
]);

function validAttribute(key, value) {
  if (typeof value !== 'string') return false;
  if (key === 'version' || key === 'run') return /^[1-9]\d{0,15}$/.test(value) && Number.isSafeInteger(Number(value));
  if (key === 'milli') return /^(?:0|-?[1-9]\d{0,9})$/.test(value) && Math.abs(Number(value)) <= 1e9;
  if (key === 'algorithm') return value === 'mean' || value === 'peak';
  if (key === 'protocol') return value === 'bounded-stack/1';
  if (key === 'parent' && value === '') return true;
  return /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(value);
}

export function receiptFromRPC(result, requested, chain, realms) {
  const raw = typeof result.tx === 'string' ? Buffer.from(result.tx, 'base64') : Buffer.alloc(0);
  if (transactionID(result.hash).hex !== requested.hex || !raw.length || raw.toString('base64') !== result.tx ||
      createHash('sha256').update(raw).digest('hex').toUpperCase() !== requested.hex) {
    throw new Error('The node returned a different transaction.');
  }
  const height = Number(result.height);
  const {index} = result;
  const response = result.tx_result?.ResponseBase;
  if (!/^[1-9]\d*$/.test(String(result.height)) || !Number.isSafeInteger(height) || !Number.isSafeInteger(index) || index < 0 ||
      !response || !Object.hasOwn(response, 'Error') || (response.Events != null && !Array.isArray(response.Events))) {
    throw new Error('The node returned an incomplete transaction receipt.');
  }
  const success = response.Error === null;
  const events = [];
  if (success && Array.isArray(response.Events)) {
    for (const [eventIndex, event] of response.Events.entries()) {
      const {type, pkg_path: realm, attrs} = event ?? {};
      const fields = eventFields.get(type);
      if (!fields) continue;
      const expectedRealm = type === 'DatasetPublished' ? realms.dataset : type.startsWith('Compute') ? realms.compute : realms.model;
      if (!expectedRealm || realm !== expectedRealm) continue;
      if (!Array.isArray(attrs)) throw new Error('A LivingGraph receipt event is incomplete.');
      const values = {};
      for (const attribute of attrs) {
        const key = attribute?.key;
        if (!fields.includes(key)) continue;
        if (Object.hasOwn(values, key) || !validAttribute(key, attribute.value)) throw new Error('A LivingGraph receipt event is invalid.');
        values[key] = attribute.value;
      }
      if (!fields.every(field => Object.hasOwn(values, field))) throw new Error('A LivingGraph receipt event is incomplete.');
      events.push({type, realm, index: eventIndex, ...values});
    }
  }
  const log = typeof response.Log === 'string' ? response.Log : '';
  const reason = success ? null : [...knownFailures].find(([message]) => log.includes(message))?.[1] ?? 'Gno rejected execution.';
  const code = response.Error?.['@type'];
  return {chain, hash: requested.hex, height, index, status: success ? 'confirmed' : 'failed',
    failure: reason, failureCode: !success && typeof code === 'string' ? code.slice(0, 120) : null, events};
}
