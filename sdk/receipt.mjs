import {createHash} from 'node:crypto';
import {transactionID} from './transaction-id.mjs';

const eventFields = new Map([
  ['DatasetPublished', ['dataset', 'version']],
  ['ModelPublished', ['model', 'dataset', 'parent', 'algorithm']],
  ['ExecutionRecorded', ['run', 'model', 'version', 'milli']],
  ['ComputeMethodPublished', ['method', 'dataset', 'version', 'protocol']],
  ['ComputeExecutionRecorded', ['run', 'method', 'milli']],
  ['ComputeOperatorRegistered', ['operator', 'realm']],
]);
const knownFailures = new Map([
  ['publisher or expected version does not match', 'Check the dataset owner and expected current version.'],
  ['create requires a user and an unused model ID', 'Use a user account and an unused model ID.'],
  ['unknown dataset version', 'That dataset version does not exist.'],
  ['unknown dataset', 'That dataset ID does not exist.'],
  ['unknown model', 'That model ID does not exist.'],
  ['invalid observation', 'One of the observations is out of range or has more than three decimal places.'],
  ['invalid revision documentation', 'The unit, source or license is not in the accepted form.'],
  ['publish requires a user and a valid dataset ID', 'Use a user account and a valid dataset ID.'],
  ['dataset does not exist', 'That dataset does not exist yet. Publish it with expected version 0.'],
  ['invalid dataset length', 'A revision holds 1 to 120 observations.'],
  ['too many observations', 'A revision holds 1 to 120 observations.'],
  ['decimal revision requires the compute realm', 'Classic methods read whole numbers only. Use a composed method for a revision with decimals.'],
  ['an operator requires a registering realm, a valid name and a function', 'Operators are registered by a realm, not by an account.'],
  ['operator name already registered', 'That operator name is taken.'],
  ['unknown operator', 'The program uses an operator that no realm has registered.'],
  ['trend needs at least two observations', 'Trend needs at least two observations.'],
  ['unknown algorithm', 'The algorithm must be mean or peak.'],
  ['record requires a user', 'Runs must be recorded from a user account.'],
  ['method requires a user, an unused ID, and an exact revision', 'Use a user account, an unused method ID and an existing revision.'],
  ['invalid program length', 'The program must hold 1 to 24 instructions.'],
  ['too many instructions', 'The program must hold 1 to 24 instructions.'],
  ['program exceeds its dependency budget', 'The program exceeds its work budget of 96 or its dependency depth of 4.'],
  ['unknown compute method', 'That composed method does not exist.'],
  ['compute value exceeds its magnitude bound', 'The result is outside the allowed magnitude.'],
  ['incompatible compute units', 'The units do not combine: addition and subtraction need equal units, multiplication a dimensionless operand.'],
  ['derived compute units are unsupported', 'The units do not combine: addition and subtraction need equal units, multiplication a dimensionless operand.'],
  ['division by zero', 'The program divides by zero on this revision.'],
  ['compute stack underflow', 'The program is not well formed: an operation has too few inputs.'],
  ['the compute program must return one value', 'The program is not well formed: it must leave exactly one value.'],
  ['invalid constant', 'The program is not well formed: a constant is out of range.'],
  ['unknown compute instruction', 'The program is not well formed: it uses an unknown instruction.'],
  ['only the report\'s author can cite', 'Only the report\'s author can cite in it.'],
]);

function validAttribute(key, value) {
  if (typeof value !== 'string') return false;
  if (key === 'version' || key === 'run') return /^[1-9]\d{0,15}$/.test(value) && Number.isSafeInteger(Number(value));
  if (key === 'milli') return /^(?:0|-?[1-9]\d{0,9})$/.test(value) && Math.abs(Number(value)) <= 1e9;
  if (key === 'algorithm') return value === 'mean' || value === 'peak';
  if (key === 'protocol') return value === 'bounded-stack/1' || value === 'bounded-stack/2';
  if (key === 'realm') return /^gno\.land\/r\/[a-z0-9_]+(?:\/[a-z0-9_]+)*$/.test(value) && value.length <= 256;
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
