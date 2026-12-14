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

export function receiptFromRPC(result, requested, chain, realms) {
  if (transactionID(result.hash).hex !== requested.hex || typeof result.tx !== 'string' ||
      createHash('sha256').update(Buffer.from(result.tx, 'base64')).digest('hex').toUpperCase() !== requested.hex) {
    throw new Error('The node returned a different transaction.');
  }
  const height = Number(result.height);
  const {index} = result;
  const response = result.tx_result?.ResponseBase;
  if (!Number.isSafeInteger(height) || height < 1 || !Number.isInteger(index) || index < 0 ||
      !response || !Object.hasOwn(response, 'Error')) {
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
      const allowed = expectedRealm && realm === expectedRealm;
      if (!allowed || !fields || !Array.isArray(attrs)) continue;
      const values = Object.fromEntries(attrs.filter(attribute =>
        fields.includes(attribute?.key) && typeof attribute.value === 'string' && attribute.value.length <= 128)
        .map(({key, value}) => [key, value]));
      if (fields.every(field => Object.hasOwn(values, field))) events.push({type, realm, index: eventIndex, ...values});
    }
  }
  const log = typeof response.Log === 'string' ? response.Log : '';
  const reason = success ? null : [...knownFailures].find(([message]) => log.includes(message))?.[1] ?? 'Gno rejected execution.';
  const code = response.Error?.['@type'];
  return {chain, hash: requested.hex, height, index, status: success ? 'confirmed' : 'failed',
    failure: reason, failureCode: !success && typeof code === 'string' ? code.slice(0, 120) : null, events};
}
