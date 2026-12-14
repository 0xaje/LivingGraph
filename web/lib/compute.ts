// Browser port of sdk/compute.mjs calculateProgram, used for unrecorded previews only.
// A preview is never a record: callers label it "Preview · not recorded".
import type {ComputeMethod} from './gno/types';

const OPS = new Set(['count', 'sum', 'mean', 'peak', '+', '-', '*', '/', 'min', 'max']);
/** Instructions added by bounded-stack/2 (ADR 0005). */
export const SERIES_OPS = new Set(['low', 'median', 'first', 'last', 'trend']);
const NAME = '[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?';

/** A contributed realm operator runs only in Gno: the browser cannot recompute it. */
export class OperatorRequired extends Error {
  operator: string;
  constructor(operator: string) {
    super(`x:${operator} is a realm operator. Only the chain replay recomputes it.`);
    this.operator = operator;
  }
}

export function programTokens(code: string): string[] {
  if (typeof code !== 'string' || !code || code.length > 800) throw new Error('A program is 1–800 characters.');
  const instructions = code.split(',').map(s => s.trim());
  if (instructions.length > 24) throw new Error('A program has at most 24 instructions.');
  for (const op of instructions) {
    if (!OPS.has(op) && !SERIES_OPS.has(op) && !/^n:(?:0|-?[1-9]\d{0,6})$/.test(op) && !new RegExp(`^@${NAME}$|^x:${NAME}$`).test(op)) {
      throw new Error(`“${op || '(empty)'}” is not a bounded-stack/2 instruction.`);
    }
  }
  return instructions;
}

/** bounded-stack/2 when the program uses a series instruction or a realm operator. */
export function programProtocol(code: string): 'bounded-stack/1' | 'bounded-stack/2' {
  try {
    return programTokens(code).some(op => SERIES_OPS.has(op) || op.startsWith('x:')) ? 'bounded-stack/2' : 'bounded-stack/1';
  } catch {
    return 'bounded-stack/1';
  }
}

export function programOperators(code: string): string[] {
  try {
    return [...new Set(programTokens(code).filter(op => op.startsWith('x:')).map(op => op.slice(2)))];
  } catch {
    return [];
  }
}

/** Exact milli-units of an observation with at most three decimal places. */
export function milliOf(value: number): bigint {
  const milli = Math.round(value * 1000);
  if (!Number.isSafeInteger(milli) || Math.abs(milli) > 1e9 || Math.abs(milli / 1000 - value) > 1e-9) throw new Error('An observation has more than three decimal places.');
  return BigInt(milli);
}

function trend(values: bigint[]): bigint {
  const n = BigInt(values.length);
  if (n < 2n) throw new Error('Trend needs at least two observations.');
  let sx = 0n, sy = 0n, sxy = 0n, sxx = 0n;
  values.forEach((v, i) => { const x = BigInt(i); sx += x; sy += v; sxy += x * v; sxx += x * x; });
  return (n * sxy - sx * sy) / (n * sxx - sx * sx);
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

/** Evaluate a program exactly as the compute realm does, in milli-units. Throws OperatorRequired for x: operators. */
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
    if (!values?.length || values.length > 120) throw new Error(`Inputs for ${method.dataset} v${method.version} are missing.`);
    const series = values.map(milliOf);
    const sum = series.reduce((t, v) => t + v, 0n);
    const sorted = [...series].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const unit = input!.unit === '1' ? '1' : input!.unit ? `unit:${input!.unit}` : `undocumented:${method.dataset}`;
    active.add(id);
    const stack: Quantity[] = [];
    for (const instruction of programTokens(method.program)) {
      if (++work > 96) throw new Error('The program exceeds the work budget of 96 steps.');
      let result: Quantity;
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
        case 'first': result = {milli: series[0], unit}; break;
        case 'last': result = {milli: series[series.length - 1], unit}; break;
        case 'trend': result = {milli: trend(series), unit: unit + '/step'}; break;
        default:
          if (instruction.startsWith('@')) result = run(instruction.slice(1));
          else if (instruction.startsWith('x:')) throw new OperatorRequired(instruction.slice(2));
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
  const series = values.map(milliOf);
  if (algorithm === 'peak') return Number(series.reduce((m, v) => (v > m ? v : m)));
  return Number(series.reduce((s, v) => s + v, 0n) / BigInt(values.length));
}

/** Human description of a bounded-stack/1 program, for method pages. */
export function describeProgram(program: string): string {
  const words: Record<string, string> = {count: 'count', sum: 'sum', mean: 'mean', peak: 'peak', '+': 'add', '-': 'subtract',
    '*': 'multiply', '/': 'divide', min: 'min', max: 'max', low: 'lowest', median: 'median', first: 'first', last: 'last', trend: 'trend per step'};
  try {
    return programTokens(program).map(op => op.startsWith('@') ? `call ${op.slice(1)}` : op.startsWith('x:') ? `operator ${op.slice(2)}`
      : op.startsWith('n:') ? `push ${op.slice(2)}` : words[op]).join(' → ');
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
        stack.push({text: op.startsWith('@') ? op.slice(1) : op.startsWith('x:') ? `${op.slice(2)}()` : op.startsWith('n:') ? op.slice(2) : op, op: false});
      }
    }
    return stack.length === 1 ? stack[0].text : program;
  } catch {
    return program;
  }
}
