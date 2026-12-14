// Browser port of sdk/compute.mjs calculateProgram, used for unrecorded previews only.
// A preview is never a record: callers label it "Preview · not recorded".
import type {ComputeMethod} from './gno/types';

const OPS = new Set(['count', 'sum', 'mean', 'peak', '+', '-', '*', '/', 'min', 'max']);

export function programTokens(code: string): string[] {
  if (typeof code !== 'string' || !code || code.length > 800) throw new Error('A program is 1–800 characters.');
  const instructions = code.split(',').map(s => s.trim());
  if (instructions.length > 24) throw new Error('A program has at most 24 instructions.');
  for (const op of instructions) {
    if (!OPS.has(op) && !/^n:(?:0|-?[1-9]\d{0,6})$/.test(op) && !/^@[a-z0-9][a-z0-9-]{0,39}$/.test(op)) {
      throw new Error(`“${op || '(empty)'}” is not a bounded-stack/1 instruction.`);
    }
  }
  return instructions;
}

export function programDependencies(code: string): string[] {
  try {
    return [...new Set(programTokens(code).filter(op => op.startsWith('@')).map(op => op.slice(1)))];
  } catch {
    return [];
  }
}

type Quantity = {milli: bigint; unit: string};
export interface InputSeries { values: number[]; unit: string | null }

/** Evaluate a bounded-stack/1 program exactly as the realm does, in milli-units. */
export function calculateProgram(root: string, definitions: Map<string, Pick<ComputeMethod, 'id' | 'dataset' | 'version' | 'program' | 'unit'> & {unit?: string}>,
  data: Map<string, InputSeries>): {milli: number; unit: string} {
  const active = new Set<string>();
  let work = 0;
  function run(id: string): Quantity {
    if (active.has(id) || active.size >= 4) throw new Error('Dependencies form a cycle or exceed depth 4.');
    const method = definitions.get(id);
    if (!method) throw new Error(`Method ${id} is not loaded.`);
    const input = data.get(`${method.dataset}/${method.version}`);
    const values = input?.values;
    if (!values?.length || values.length > 32) throw new Error(`Inputs for ${method.dataset} v${method.version} are missing.`);
    const sum = values.reduce((t, v) => t + BigInt(v), 0n);
    const unit = input!.unit === '1' ? '1' : input!.unit ? `unit:${input!.unit}` : `undocumented:${method.dataset}`;
    active.add(id);
    const stack: Quantity[] = [];
    for (const instruction of programTokens(method.program)) {
      if (++work > 96) throw new Error('The program exceeds the work budget of 96 steps.');
      let result: Quantity;
      switch (instruction) {
        case 'count': result = {milli: BigInt(values.length) * 1000n, unit: '1'}; break;
        case 'sum': result = {milli: sum * 1000n, unit}; break;
        case 'mean': result = {milli: sum * 1000n / BigInt(values.length), unit}; break;
        case 'peak': result = {milli: BigInt(Math.max(...values)) * 1000n, unit}; break;
        default:
          if (instruction.startsWith('@')) result = run(instruction.slice(1));
          else if (instruction.startsWith('n:')) result = {milli: BigInt(Number(instruction.slice(2))) * 1000n, unit: '1'};
          else {
            if (stack.length < 2) throw new Error(`“${instruction}” needs two values on the stack.`);
            const right = stack.pop()!;
            const left = stack.pop()!;
            result = binary(instruction, left, right);
          }
      }
      if (result.milli < -1000000000n || result.milli > 1000000000n) throw new Error('A value exceeds ±1,000,000.000.');
      stack.push(result);
    }
    active.delete(id);
    if (stack.length !== 1) throw new Error(`The program leaves ${stack.length} values; it must leave exactly one.`);
    if (method.unit && stack[0].unit !== method.unit) {
      throw new Error('The output unit does not match the published definition.');
    }
    return stack[0];
  }
  const out = run(root);
  return {milli: Number(out.milli), unit: out.unit};
}

function binary(op: string, left: Quantity, right: Quantity): Quantity {
  if (op !== '*' && op !== '/' && left.unit !== right.unit) throw new Error(`“${op}” needs equal units (${left.unit} vs ${right.unit}).`);
  if (op === '*') {
    if (left.unit !== '1' && right.unit !== '1') throw new Error('Multiplication needs one dimensionless operand.');
    return {milli: left.milli * right.milli / 1000n, unit: left.unit === '1' ? right.unit : left.unit};
  }
  if (op === '/') {
    if (right.milli === 0n) throw new Error('Division by zero.');
    if (right.unit === '1') return {milli: left.milli * 1000n / right.milli, unit: left.unit};
    if (left.unit === right.unit) return {milli: left.milli * 1000n / right.milli, unit: '1'};
    throw new Error('Division needs a dimensionless denominator or equal units.');
  }
  switch (op) {
    case '+': return {milli: left.milli + right.milli, unit: left.unit};
    case '-': return {milli: left.milli - right.milli, unit: left.unit};
    case 'min': return left.milli < right.milli ? left : right;
    case 'max': return left.milli > right.milli ? left : right;
    default: throw new Error('Unknown operation.');
  }
}

/** Classic model arithmetic (model.gno): mean truncates toward zero; peak is the maximum. */
export function classicMilli(algorithm: 'mean' | 'peak', values: number[]): number {
  if (!values.length) throw new Error('No observations.');
  if (algorithm === 'peak') return Math.max(...values) * 1000;
  return Number(values.reduce((s, v) => s + BigInt(v), 0n) * 1000n / BigInt(values.length));
}

/** Human description of a bounded-stack/1 program, for method pages. */
export function describeProgram(program: string): string {
  const words: Record<string, string> = {count: 'count', sum: 'sum', mean: 'mean', peak: 'peak', '+': 'add', '-': 'subtract',
    '*': 'multiply', '/': 'divide', min: 'min', max: 'max'};
  try {
    return programTokens(program).map(op => op.startsWith('@') ? `call ${op.slice(1)}` : op.startsWith('n:') ? `push ${op.slice(2)}` : words[op]).join(' → ');
  } catch {
    return program;
  }
}

/** Render a bounded-stack/1 program as an infix formula: "mean,@initial-mean,-" → "mean − initial-mean". */
export function infixProgram(program: string): string {
  const symbol: Record<string, string> = {'+': '+', '-': '−', '*': '×', '/': '÷'};
  try {
    const stack: {text: string; op: boolean}[] = [];
    for (const op of programTokens(program)) {
      if (op in symbol || op === 'min' || op === 'max') {
        const b = stack.pop(), a = stack.pop();
        if (!a || !b) return program;
        const wrap = (x: {text: string; op: boolean}) => x.op ? `(${x.text})` : x.text;
        stack.push(op in symbol ? {text: `${wrap(a)} ${symbol[op]} ${wrap(b)}`, op: true} : {text: `${op}(${a.text}, ${b.text})`, op: false});
      } else {
        stack.push({text: op.startsWith('@') ? op.slice(1) : op.startsWith('n:') ? op.slice(2) : op, op: false});
      }
    }
    return stack.length === 1 ? stack[0].text : program;
  } catch {
    return program;
  }
}
