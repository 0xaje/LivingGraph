import {MAX_OBSERVATIONS, SCHEMAS, datasetID, integer, milliOf} from './client.mjs';

export const PROTOCOLS = new Set(['bounded-stack/1', 'bounded-stack/2']);
const ops = new Set(['count', 'sum', 'mean', 'peak', '+', '-', '*', '/', 'min', 'max']);
/** Instructions added by bounded-stack/2 (ADR 0005). */
export const SERIES_OPS = new Set(['low', 'median', 'first', 'last', 'trend']);
const account = /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/;
const realmPath = /^gno\.land\/r\/[a-z0-9_]+(?:\/[a-z0-9_]+)*$/;
const slug = '[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?';
const unitPattern = /^(?:1|unit:[!-~]{1,24}|undocumented:[a-z0-9-]{1,40})(?:\/step)*$/;

/** A contributed realm operator runs only in Gno, so offline arithmetic cannot recompute it. */
export class OperatorRequired extends Error {
  constructor(name) {
    super(`x:${name} is a realm operator; only the chain replay recomputes it.`);
    this.operator = name;
  }
}

export function tokens(code) {
  if (typeof code !== 'string' || !code || code.length > 800) throw new Error('Invalid program size.');
  const instructions = code.split(',');
  if (instructions.length > 24 || instructions.some(op => !ops.has(op) && !SERIES_OPS.has(op) &&
      !/^n:(?:0|-?[1-9]\d{0,6})$/.test(op) && !new RegExp(`^[@]${slug}$|^x:${slug}$`).test(op))) throw new Error('Invalid compute instruction.');
  return instructions;
}

/** The protocol a program needs: bounded-stack/2 when it uses a series instruction or a realm operator. */
export function protocolOf(program) {
  return tokens(program).some(op => SERIES_OPS.has(op) || op.startsWith('x:')) ? 'bounded-stack/2' : 'bounded-stack/1';
}

function methodRow(row) {
  const [id, owner, dataset, version, parent, schema, protocol, steps, depth, unit, program] = row;
  if (row.length !== 11 || !SCHEMAS.has(schema) || !PROTOCOLS.has(protocol) || !account.test(owner) ||
      !unitPattern.test(unit)) throw new Error('Invalid compute definition.');
  const instructions = tokens(program);
  const dependencies = [...new Set(instructions.filter(op => op.startsWith('@')).map(op => datasetID(op.slice(1))))];
  const operators = [...new Set(instructions.filter(op => op.startsWith('x:')).map(op => datasetID(op.slice(2))))];
  if (protocol === 'bounded-stack/1' && protocolOf(program) !== protocol) throw new Error('Invalid compute definition.');
  return {id: datasetID(id), owner, dataset: datasetID(dataset), version: integer(version, 1), parent: parent ? datasetID(parent) : null,
    schema, protocol, steps: integer(steps, 1, 96), depth: integer(depth, 1, 4), unit, program, dependencies, operators};
}

function operatorRow(row) {
  const [name, realm, ratio] = row;
  if (row.length !== 3 || !realmPath.test(realm) || !['true', 'false'].includes(ratio)) throw new Error('Invalid compute operator.');
  return {name: datasetID(name), realm, ratio: ratio === 'true'};
}

export async function computeOperators(client, offset = 0) {
  if (!client.computeRealm) throw new Error('The compute realm is not configured.');
  integer(offset, 0);
  const observedHeight = await client.status();
  const result = await client.render(client.computeRealm, `api-v2/operators/${offset}`, observedHeight);
  const [head, ...rows] = result.slice(0, -1).split('\n');
  const match = /^livinggraph\/compute-operators\/1\t(0|[1-9]\d{0,5})$/.exec(head);
  // Realms deployed before ADR 0005 have no operators.
  if (!match) return {items: [], total: 0, chain: client.chain, realm: client.computeRealm, observedHeight};
  if (!result.endsWith('\n') || rows.length > 20) throw new Error('Invalid compute response.');
  return {items: rows.filter(Boolean).map(row => operatorRow(row.split('\t'))), total: Number(match[1]),
    chain: client.chain, realm: client.computeRealm, observedHeight};
}

/** Pinned and latest results of a compute method. Null when the realm predates drift reads. */
export async function computeDrift(client, id) {
  if (!client.computeRealm) throw new Error('The compute realm is not configured.');
  const method = datasetID(id);
  const observedHeight = await client.status();
  const result = await client.render(client.computeRealm, `api-v2/drift/${method}`, observedHeight);
  if (!result.startsWith('livinggraph/compute-drift/1\n')) return null;
  const rows = result.slice(0, -1).split('\n').slice(1).filter(Boolean);
  if (!result.endsWith('\n') || rows.length > 1) throw new Error('Invalid compute response.');
  if (!rows.length) return null;
  const [name, version, milli, latest, current] = rows[0].split('\t');
  if (name !== method) throw new Error('The realm returned the wrong drift.');
  return {method, version: integer(version, 1), milli: integer(milli, -1e9, 1e9), latest: integer(latest, 1),
    current: integer(current, -1e9, 1e9), chain: client.chain, observedHeight};
}

export async function computeRead(client, kind, id) {
  if (!client.computeRealm) throw new Error('The compute realm is not configured.');
  const collections = ['methods', 'method'];
  if (!collections.includes(kind) && !['run', 'replay'].includes(kind)) throw new Error('Invalid compute resource.');
  const identifier = kind === 'method' ? datasetID(id) : integer(id, kind === 'methods' ? 0 : 1);
  const observedHeight = await client.status();
  if (kind === 'run') {
    // Realms from ADR 0005 also name the realm that recorded a run.
    const typed = await client.render(client.computeRealm, `api-v2/run/${identifier}`, observedHeight);
    if (typed.startsWith('livinggraph/compute-run/2\n')) {
      const rows = typed.slice(0, -1).split('\n').slice(1);
      if (!typed.endsWith('\n') || rows.length > 1) throw new Error('Invalid compute response.');
      let item = null;
      if (rows.length && rows[0]) {
        const row = rows[0].split('\t');
        if (row.length !== 5 || !account.test(row[3]) || (row[4] && !realmPath.test(row[4]))) throw new Error('Invalid compute record.');
        item = {id: integer(row[0], 1), method: datasetID(row[1]), milli: integer(row[2], -1e9, 1e9), runner: row[3], realm: row[4] || null};
        if (item.id !== identifier) throw new Error('The realm returned the wrong compute record.');
      }
      return {item, chain: client.chain, realm: client.computeRealm, observedHeight};
    }
  }
  const result = await client.render(client.computeRealm, `api-v1/${kind}/${identifier}`, observedHeight);
  const rows = result.slice(0, -1).split('\n');
  const header = collections.includes(kind) ? 'methods' : kind;
  if (!result.endsWith('\n') || rows.shift() !== `livinggraph/compute-${header}/1` || rows.length > (kind === 'methods' ? 20 : 1)) {
    throw new Error('Invalid compute response.');
  }
  const fields = rows.map(row => row.split('\t'));
  let item;
  if (kind === 'methods') item = fields.map(methodRow);
  else if (fields.length) {
    const row = fields[0];
    if (kind === 'method') item = methodRow(row);
    else if (kind === 'run' && row.length === 4 && account.test(row[3])) {
      item = {id: integer(row[0], 1), method: datasetID(row[1]), milli: integer(row[2], -1e9, 1e9), runner: row[3], realm: null};
    } else if (kind === 'replay' && row.length === 3 && ['true', 'false'].includes(row[2])) {
      item = {id: integer(row[0], 1), milli: integer(row[1], -1e9, 1e9), matches: row[2] === 'true'};
    } else throw new Error('Invalid compute record.');
    if (item.id !== identifier) throw new Error('The realm returned the wrong compute record.');
  }
  return {item: item ?? null, chain: client.chain, realm: client.computeRealm, observedHeight};
}

export function calculateProgram(root, definitions, data) {
  const active = new Set();
  let work = 0;
  function run(id) {
    if (active.has(id) || active.size >= 4) throw new Error('Invalid compute dependencies.');
    const method = definitions.get(id);
    if (!method) throw new Error('Missing compute method.');
    const input = data.get(`${method.dataset}/${method.version}`);
    const values = input?.values;
    if (!Array.isArray(values) || !values.length || values.length > MAX_OBSERVATIONS) throw new Error('Missing compute inputs.');
    const observations = values.map(value => BigInt(milliOf(value)));
    const sum = observations.reduce((total, value) => total + value, 0n);
    const sorted = [...observations].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const inputUnit = input.documentation?.unit;
    const unit = inputUnit === '1' ? '1' : inputUnit ? `unit:${inputUnit}` : `undocumented:${method.dataset}`;
    active.add(id);
    const stack = [];
    for (const instruction of tokens(method.program)) {
      if (++work > 96) throw new Error('Compute budget exceeded.');
      let result;
      switch (instruction) {
        case 'count': result = {milli: BigInt(values.length) * 1000n, unit: '1'}; break;
        case 'sum': result = {milli: sum, unit}; break;
        case 'mean': result = {milli: sum / BigInt(values.length), unit}; break;
        case 'peak': result = {milli: sorted[sorted.length - 1], unit}; break;
        case 'low': result = {milli: sorted[0], unit}; break;
        case 'median': {
          const n = sorted.length;
          result = {milli: n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2n, unit};
          break;
        }
        case 'first': result = {milli: observations[0], unit}; break;
        case 'last': result = {milli: observations[observations.length - 1], unit}; break;
        case 'trend': result = {milli: trend(observations), unit: unit + '/step'}; break;
        default: {
          if (instruction.startsWith('@')) result = run(instruction.slice(1));
          else if (instruction.startsWith('x:')) throw new OperatorRequired(instruction.slice(2));
          else if (instruction.startsWith('n:')) result = {milli: BigInt(integer(instruction.slice(2), -1e6, 1e6)) * 1000n, unit: '1'};
          else {
            if (stack.length < 2) throw new Error('Compute stack underflow.');
            const right = stack.pop();
            const left = stack.pop();
            result = binary(instruction, left, right);
          }
        }
      }
      if (result.milli < -1000000000n || result.milli > 1000000000n) throw new Error('Compute value exceeds its bound.');
      stack.push(result);
    }
    active.delete(id);
    if (stack.length !== 1) throw new Error('The compute program did not return one value.');
    if (method.unit && stack[0].unit !== method.unit) throw new Error('Compute output unit does not match its definition.');
    return stack[0];
  }
  return Number(run(root).milli);
}

/** Least-squares slope per observation, truncated toward zero exactly as Go integer division does. */
function trend(values) {
  const n = BigInt(values.length);
  if (n < 2n) throw new Error('Trend needs at least two observations.');
  let sx = 0n; let sy = 0n; let sxy = 0n; let sxx = 0n;
  values.forEach((value, index) => {
    const x = BigInt(index);
    sx += x; sy += value; sxy += x * value; sxx += x * x;
  });
  return (n * sxy - sx * sy) / (n * sxx - sx * sx);
}

function binary(op, left, right) {
  if (op !== '*' && op !== '/' && left.unit !== right.unit) throw new Error('Incompatible compute units.');
  if (op === '*') {
    if (left.unit !== '1' && right.unit !== '1') throw new Error('Derived compute units are unsupported.');
    return {milli: left.milli * right.milli / 1000n, unit: left.unit === '1' ? right.unit : left.unit};
  }
  if (op === '/') {
    if (right.milli === 0n) throw new Error('Division by zero.');
    if (right.unit === '1') return {milli: left.milli * 1000n / right.milli, unit: left.unit};
    if (left.unit === right.unit) return {milli: left.milli * 1000n / right.milli, unit: '1'};
    throw new Error('Incompatible compute units.');
  }
  switch (op) {
    case '+': return {milli: left.milli + right.milli, unit: left.unit};
    case '-': return {milli: left.milli - right.milli, unit: left.unit};
    case 'min': return left.milli < right.milli ? left : right;
    case 'max': return left.milli > right.milli ? left : right;
    default: throw new Error('Invalid compute operation.');
  }
}

export async function computeInputs(client, root, height) {
  const definitions = new Map();
  const data = new Map();
  async function resolve(id, ancestors) {
    if (ancestors.has(id) || ancestors.size >= 4) throw new Error('Invalid compute dependency graph.');
    if (definitions.has(id)) return;
    if (definitions.size >= 96) throw new Error('Compute dependency budget exceeded.');
    const {item} = await computeRead(client, 'method', id);
    if (!item) throw new Error('Missing compute dependency.');
    definitions.set(id, item);
    const key = `${item.dataset}/${item.version}`;
    if (!data.has(key)) {
      const [revision, documentation] = await Promise.all([
        client.revision(item.dataset, item.version, height), client.revisionMetadata(item.dataset, item.version, height),
      ]);
      data.set(key, {...revision, documentation});
    }
    const next = new Set([...ancestors, id]);
    for (const dependency of item.dependencies) await resolve(dependency, next);
  }
  await resolve(root, new Set());
  return {definitions, data};
}
