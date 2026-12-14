import {datasetID, integer} from './client.mjs';

const algorithm = 'bounded-stack/1';
const inputSchema = 'integer-series/1';
const ops = new Set(['count', 'sum', 'mean', 'peak', '+', '-', '*', '/', 'min', 'max']);
const account = /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/;

function tokens(code) {
  if (typeof code !== 'string' || !code || code.length > 800) throw new Error('Invalid program size.');
  const instructions = code.split(',');
  if (instructions.length > 24 || instructions.some(op => !ops.has(op) &&
      !/^n:(?:0|-?[1-9]\d{0,6})$/.test(op) && !/^@[a-z0-9][a-z0-9-]{0,39}$/.test(op))) throw new Error('Invalid compute instruction.');
  return instructions;
}

function methodRow(row) {
  const [id, owner, dataset, version, parent, schema, protocol, steps, depth, unit, program] = row;
  if (row.length !== 11 || schema !== inputSchema || protocol !== algorithm || !account.test(owner) ||
      !/^(?:1|unit:[!-~]{1,24}|undocumented:[a-z0-9-]{1,40})$/.test(unit)) throw new Error('Invalid compute definition.');
  const dependencies = [...new Set(tokens(program).filter(op => op.startsWith('@')).map(op => datasetID(op.slice(1))))];
  return {id: datasetID(id), owner, dataset: datasetID(dataset), version: integer(version, 1), parent: parent ? datasetID(parent) : null,
    schema, protocol, steps: integer(steps, 1, 96), depth: integer(depth, 1, 4), unit, program, dependencies};
}

export async function computeRead(client, kind, id) {
  if (!client.computeRealm) throw new Error('The compute realm is not configured.');
  const collections = ['methods', 'method'];
  if (!collections.includes(kind) && !['run', 'replay'].includes(kind)) throw new Error('Invalid compute resource.');
  const identifier = kind === 'method' ? datasetID(id) : integer(id, kind === 'methods' ? 0 : 1);
  const observedHeight = await client.status();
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
      item = {id: integer(row[0], 1), method: datasetID(row[1]), milli: integer(row[2], -1e9, 1e9), runner: row[3]};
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
    if (!Array.isArray(values) || !values.length || values.length > 32) throw new Error('Missing compute inputs.');
    const observations = values.map(value => BigInt(integer(value, -1e6, 1e6)));
    const sum = observations.reduce((total, value) => total + value, 0n);
    const inputUnit = input.documentation?.unit;
    const unit = inputUnit === '1' ? '1' : inputUnit ? `unit:${inputUnit}` : `undocumented:${method.dataset}`;
    active.add(id);
    const stack = [];
    for (const instruction of tokens(method.program)) {
      if (++work > 96) throw new Error('Compute budget exceeded.');
      let result;
      switch (instruction) {
        case 'count': result = {milli: BigInt(values.length) * 1000n, unit: '1'}; break;
        case 'sum': result = {milli: sum * 1000n, unit}; break;
        case 'mean': result = {milli: sum * 1000n / BigInt(values.length), unit}; break;
        case 'peak': result = {milli: BigInt(Math.max(...values)) * 1000n, unit}; break;
        default: {
          if (instruction.startsWith('@')) result = run(instruction.slice(1));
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
