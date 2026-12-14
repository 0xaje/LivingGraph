// Browser port of sdk/evidence.mjs verifyProof: checks a downloaded proof with Web Crypto, trusting no server.
import {calculateProgram, classicMilli} from './compute.ts';
import {transactionID} from './tx-id.js';

const enc = new TextEncoder();
async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const bytes = typeof data === 'string' ? enc.encode(data) : data;
  const hash = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}
function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function int(v: unknown, min: number, max = Number.MAX_SAFE_INTEGER): number {
  const n = typeof v === 'string' && /^-?\d+$/.test(v) ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < min || n > max) throw new Error('A number in the proof is out of range.');
  return n;
}
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
function slug(v: unknown): string {
  if (typeof v !== 'string' || !SLUG.test(v)) throw new Error('An ID in the proof is invalid.');
  return v;
}

export interface VerifiedProof { schema: string; chain: string; run: number; milli: number; hash: string; checks: string[] }

/** Throws with a plain reason when any check fails. */
export async function verifyProof(proof: any): Promise<VerifiedProof> {
  const checks: string[] = [];
  const {schema, chain, run, transaction, replay, source} = proof ?? {};
  const computed = schema === 'livinggraph/compute-proof/1';
  if ((!computed && schema !== 'livinggraph/run-proof/1') || typeof chain !== 'string' || !chain ||
      !Array.isArray(source) || !source.every((e: any) => /^[a-f0-9]{64}$/.test(e?.sha256))) throw new Error('This is not a LivingGraph run proof.');
  checks.push(`Schema ${schema} on chain ${chain}`);
  const tx = fromBase64(transaction.rawBase64);
  if (!tx.length || toBase64(tx) !== transaction.rawBase64 || (await sha256Hex(tx)).toUpperCase() !== transactionID(transaction.hash).hex) {
    throw new Error('Transaction bytes do not match the proof hash.');
  }
  checks.push('SHA-256 of the raw transaction equals its hash');
  int(transaction.height, 1); int(transaction.index, 0); transactionID(transaction.blockHash);
  const id = int(run.id, 1);
  const milli = int(run.milli, -1e9, 1e9);
  const event = transaction.event;
  const expected = computed ? 'ComputeExecutionRecorded' : 'ExecutionRecorded';
  if (event?.type !== expected || int(event.run, 1) !== id || int(event.milli, -1e9, 1e9) !== milli ||
      !source.some((e: any) => e.realm === event.realm && e.file === (computed ? 'compute.gno' : 'model.gno'))) {
    throw new Error('The execution event does not match the run.');
  }
  checks.push(`${expected} event for run ${id} at block ${transaction.height}`);
  const inputs = computed ? proof.inputs : [proof.input];
  if (!Array.isArray(inputs) || !inputs.length || inputs.length > 96) throw new Error('The proof has no valid inputs.');
  const data = new Map<string, {values: number[]; unit: string | null}>();
  for (const input of inputs) {
    const key = `${slug(input.id)}/${int(input.version, 1)}`;
    if (data.has(key) || input.schema !== 'integer-series/1' || !source.some((e: any) => e.realm === input.realm && e.file === 'dataset.gno') ||
        !Array.isArray(input.values) || !input.values.length || input.values.length > 32 ||
        input.values.some((v: unknown) => typeof v !== 'number' || int(v, -1e6, 1e6) !== v)) throw new Error('A pinned input is invalid.');
    const canonical = JSON.stringify(['livinggraph/inputs/1', chain, input.realm, input.id, input.version, input.values]);
    const sha = await sha256Hex(canonical);
    if (canonical !== input.canonical || sha !== input.sha256) throw new Error(`The digest of ${key} does not match its values.`);
    const doc = input.documentation ?? {id: input.id, version: input.version, unit: null, source: null, license: null};
    const docHash = await sha256Hex(JSON.stringify(['livinggraph/input-documentation/1', sha, doc.unit, doc.source, doc.license]));
    if (docHash !== input.documentationHash || doc.id !== input.id || doc.version !== input.version) throw new Error(`The documentation digest of ${key} does not match.`);
    data.set(key, {values: input.values, unit: doc.unit});
    checks.push(`Input ${input.id} v${input.version}: values and documentation match SHA-256 ${sha.slice(0, 12)}…`);
  }
  let calculated: number;
  if (computed) {
    if (event.method !== run.method || !Array.isArray(proof.methods) || !proof.methods.length || proof.methods.length > 96 ||
        proof.methods.some((m: any) => m.schema !== 'integer-series/1' || m.protocol !== 'bounded-stack/1')) throw new Error('The proof’s methods are invalid.');
    const defs = new Map<string, any>(proof.methods.map((m: any) => [slug(m.id), m]));
    if (defs.size !== proof.methods.length) throw new Error('The proof repeats a method.');
    calculated = calculateProgram(run.method, defs, data).milli;
  } else {
    const {input, model} = proof;
    if (event.model !== run.model || run.model !== model.id || run.version !== input.version || int(event.version, 1) !== run.version ||
        model.dataset !== input.id || !['mean', 'peak'].includes(model.algorithm)) throw new Error('The method and input do not match the run.');
    calculated = classicMilli(model.algorithm, input.values);
  }
  if (calculated !== milli || replay.independentlyCalculatedMilli !== milli || replay.realm?.matches !== true || replay.realm.milli !== milli || replay.realm.id !== id) {
    throw new Error(`The result does not reproduce: recalculated ${calculated / 1000}, recorded ${milli / 1000}.`);
  }
  checks.push(`Recalculated ${calculated} milli-units here; the record and the realm replay agree`);
  return {schema, chain, run: id, milli, hash: transactionID(transaction.hash).hex, checks};
}
