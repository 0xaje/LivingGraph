// Live validation and previews for the contribute flow. Mirrors the realms; the realm stays authoritative.
import {documentation, parseSeries, program as checkProgram, SLUG, type ActionID} from './adena/actions.ts';
import {calculateProgram, classicMilli} from './compute.ts';
import {formatMilli} from './format.ts';

export interface Ctx {
  chain: string;
  height: number;
  datasets: {id: string; owner: string; latest: number; series: number[][]; units: (string | null)[]}[];
  models: {id: string; owner: string; dataset: string; algorithm: 'mean' | 'peak'; parent: string | null}[];
  computeMethods: {id: string; owner: string; dataset: string; version: number; program: string; unit: string; parent: string | null}[];
  runs: {kind: 'run' | 'compute-run'; id: number; method: string; dataset: string; version: number; milli: number}[];
  nextRun: number;
  nextComputeRun: number;
}

export type Values = Record<string, string>;
export type Errors = Partial<Record<string, string>>;

/** The fields each action needs, in order. */
export const fieldsFor: Record<ActionID, string[]> = {
  publish: ['id', 'series', 'unit', 'source', 'license'],
  revise: ['id', 'expected', 'series', 'unit', 'source', 'license'],
  create: ['dataset', 'id', 'algorithm'],
  compose: ['dataset', 'version', 'id', 'program'],
  fork: ['parent', 'id', 'algorithm', 'program'],
  record: ['id', 'version'],
};

const slugError = (v: string | undefined, label: string) =>
  !v ? `${label} is required.` : SLUG.test(v) ? null : `${label}: 1–40 lowercase letters, digits or hyphens, not starting or ending with a hyphen.`;

/** Classic or compute, for a fork parent or a method to record. */
export function methodKind(ctx: Ctx, id: string | undefined): 'model' | 'compute' | null {
  if (!id) return null;
  if (ctx.models.some(m => m.id === id)) return 'model';
  if (ctx.computeMethods.some(m => m.id === id)) return 'compute';
  return null;
}

/** Per-field errors, checked against the realm rules and the objects loaded at ctx.height. */
export function validate(action: ActionID, v: Values, ctx: Ctx): Errors {
  const e: Errors = {};
  const ds = ctx.datasets.find(d => d.id === (action === 'publish' || action === 'revise' ? v.id : v.dataset));
  const set = (k: string, msg: string | null) => { if (msg) e[k] = msg; };
  const series = () => { try { parseSeries(v.series); } catch (err) { e.series = (err as Error).message; } };
  const docs = () => {
    try { documentation(v); } catch (err) {
      const msg = (err as Error).message;
      const key = msg.startsWith('Unit') ? 'unit' : msg.startsWith('Source') ? 'source' : 'license';
      e[key] = msg;
      for (const k of ['unit', 'source', 'license']) if (!v[k]?.trim() && !e[k]) e[k] = 'Fill all three, or leave all three empty.';
    }
  };
  switch (action) {
    case 'publish':
      set('id', slugError(v.id, 'Dataset ID') ?? (ds ? `${v.id} already exists. Revise it instead, if you own it.` : null));
      series(); docs(); break;
    case 'revise':
      set('id', !v.id ? 'Choose a dataset.' : !ds ? `${v.id} is not a dataset on ${ctx.chain}.` : null);
      if (ds && v.expected !== String(ds.latest)) set('expected', `The chain is at v${ds.latest} (block ${ctx.height}). Expected version must be ${ds.latest}.`);
      series(); docs(); break;
    case 'create':
      set('dataset', !v.dataset ? 'Choose a dataset.' : !ds ? `${v.dataset} is not a dataset on ${ctx.chain}.` : null);
      set('id', slugError(v.id, 'Method ID') ?? (ctx.models.some(m => m.id === v.id) ? `${v.id} is taken. Choose another ID.` : null));
      set('algorithm', v.algorithm === 'mean' || v.algorithm === 'peak' ? null : 'Choose mean or peak.');
      break;
    case 'compose': {
      set('dataset', !v.dataset ? 'Choose a dataset.' : !ds ? `${v.dataset} is not a dataset on ${ctx.chain}.` : null);
      const n = Number(v.version);
      set('version', ds && !(Number.isInteger(n) && n >= 1 && n <= ds.latest) ? `Choose a revision from v1 to v${ds.latest}.` : null);
      set('id', slugError(v.id, 'Method ID') ?? (ctx.computeMethods.some(m => m.id === v.id) ? `${v.id} is taken. Choose another ID.` : null));
      set('program', programError(v.program));
      break;
    }
    case 'fork': {
      const kind = methodKind(ctx, v.parent);
      set('parent', !v.parent ? 'Choose the method to fork.' : !kind ? `${v.parent} is not a method on ${ctx.chain}.` : null);
      const taken = kind === 'compute' ? ctx.computeMethods.some(m => m.id === v.id) : ctx.models.some(m => m.id === v.id);
      set('id', slugError(v.id, 'New method ID') ?? (taken ? `${v.id} is taken. Choose another ID.` : null));
      if (kind === 'model') set('algorithm', v.algorithm === 'mean' || v.algorithm === 'peak' ? null : 'Choose mean or peak.');
      if (kind === 'compute') set('program', programError(v.program));
      break;
    }
    case 'record': {
      const kind = methodKind(ctx, v.id);
      set('id', !v.id ? 'Choose a method.' : !kind ? `${v.id} is not a method on ${ctx.chain}.` : null);
      if (kind === 'model') {
        const m = ctx.models.find(x => x.id === v.id)!;
        const d = ctx.datasets.find(x => x.id === m.dataset);
        const n = Number(v.version);
        set('version', d && !(Number.isInteger(n) && n >= 1 && n <= d.latest) ? `Choose a revision from v1 to v${d.latest}.` : null);
      }
      break;
    }
  }
  return e;
}

function programError(p: string | undefined): string | null {
  if (!p?.trim()) return 'Write a program, for example mean or mean,@initial-mean,-';
  try { checkProgram(p); return null; } catch (err) { return (err as Error).message; }
}

/** Values the prepared call needs, derived from the form (kinds, defaults). */
export function callValues(action: ActionID, v: Values, ctx: Ctx): Values {
  if (action === 'publish') return {...v, expected: '0'};
  if (action === 'fork') return {...v, parentKind: methodKind(ctx, v.parent) === 'compute' ? 'compute' : 'model'};
  if (action === 'record') return {...v, methodKind: methodKind(ctx, v.id) === 'compute' ? 'compute' : 'model'};
  return v;
}

export interface Preview {
  /** Seal input: the dataset's revisions, plus the new one for publish and revise. */
  seal: {dataset: string; revisions: number[][]; pinned: number | null; added: boolean} | null;
  value: {milli: number; dataset: string; method: string; version: number; label: string} | null;
  valueError: string | null;
  changes: string[];
  unchanged: string[];
}

function computeDefs(ctx: Ctx, extra?: {id: string; dataset: string; version: number; program: string}) {
  const defs = new Map(ctx.computeMethods.map(m => [m.id, {...m}]));
  if (extra) defs.set(extra.id, {...extra, unit: ''} as never);
  const data = new Map<string, {values: number[]; unit: string | null}>();
  for (const d of ctx.datasets) d.series.forEach((values, i) => { if (values.length) data.set(`${d.id}/${i + 1}`, {values, unit: d.units[i] ?? null}); });
  return {defs, data};
}

export function preview(action: ActionID, v: Values, ctx: Ctx): Preview {
  const out: Preview = {seal: null, value: null, valueError: null, changes: [], unchanged: []};
  const runsOn = (dataset: string) => ctx.runs.filter(r => r.dataset === dataset).sort((a, b) => a.version - b.version || a.id - b.id);
  const keep = (dataset: string) => runsOn(dataset).slice(0, 3).map(r =>
    `${r.kind === 'run' ? 'Run' : 'Composed run'} ${r.id} stays pinned to v${r.version} and still replays to ${formatMilli(r.milli)}.`);

  if (action === 'publish' || action === 'revise') {
    const ds = ctx.datasets.find(d => d.id === v.id);
    let values: number[] = [];
    try { values = parseSeries(v.series); } catch {}
    const base = action === 'revise' && ds ? ds.series : [];
    const next = base.length + 1;
    out.seal = {dataset: v.id || 'new-dataset', revisions: values.length ? [...base, values] : base, pinned: values.length ? next : null, added: values.length > 0};
    out.changes.push(action === 'publish' ? `A new dataset ${v.id || '…'} appears with v1${values.length ? ` (${values.length} values)` : ''}.` : `${v.id || 'The dataset'} gains v${next}${values.length ? ` (${values.length} values)` : ''}.`);
    if (v.unit || v.source || v.license) out.changes.push(`v${next} carries its unit, source and license, with a SHA-256 digest in the manifest.`);
    out.unchanged.push(action === 'publish' ? 'No existing dataset, method or run changes.' : `v1–v${next - 1} stay exactly as they are; nobody can edit a revision.`);
    if (ds) out.unchanged.push(...keep(ds.id));
    return out;
  }
  if (action === 'create' || (action === 'fork' && methodKind(ctx, v.parent) === 'model')) {
    const parent = ctx.models.find(m => m.id === v.parent);
    const datasetId = action === 'create' ? v.dataset : parent?.dataset;
    const ds = ctx.datasets.find(d => d.id === datasetId);
    const algorithm = v.algorithm === 'peak' ? 'peak' : v.algorithm === 'mean' ? 'mean' : null;
    if (ds && algorithm) {
      const values = ds.series[ds.latest - 1] ?? [];
      if (values.length) out.value = {milli: classicMilli(algorithm, values), dataset: ds.id, method: v.id || 'new-method', version: ds.latest, label: algorithm};
      out.seal = {dataset: ds.id, revisions: ds.series, pinned: ds.latest, added: false};
    }
    out.changes.push(`A new method ${v.id || '…'} reads ${datasetId ?? 'the dataset'}${parent ? `, naming ${parent.id} as its parent` : ''}.`);
    out.changes.push('Nothing is recorded yet: a run is a separate, explicit step.');
    if (parent) out.unchanged.push(`${parent.id} and its runs are unchanged.`);
    if (ds) out.unchanged.push(`${ds.id} is unchanged.`, ...keep(ds.id).slice(0, 2));
    return out;
  }
  if (action === 'compose' || action === 'fork') {
    const parent = ctx.computeMethods.find(m => m.id === v.parent);
    const dataset = action === 'compose' ? v.dataset : parent?.dataset;
    const version = action === 'compose' ? Number(v.version) : parent?.version;
    const ds = ctx.datasets.find(d => d.id === dataset);
    if (ds && version) {
      out.seal = {dataset: ds.id, revisions: ds.series, pinned: version, added: false};
      try {
        checkProgram(v.program);
        const id = v.id || '__preview__';
        const {defs, data} = computeDefs(ctx, {id, dataset: ds.id, version, program: v.program});
        out.value = {milli: calculateProgram(id, defs, data).milli, dataset: ds.id, method: v.id || 'new-method', version, label: 'composed'};
      } catch (err) { out.valueError = (err as Error).message; }
    }
    out.changes.push(`A composed method ${v.id || '…'} is published, pinned to ${dataset ?? 'a dataset'}${version ? ` v${version}` : ''}${parent ? `, naming ${parent.id} as its parent` : ''}.`);
    out.changes.push('Nothing is recorded yet: a run is a separate, explicit step.');
    if (parent) out.unchanged.push(`${parent.id} and its runs are unchanged.`);
    out.unchanged.push('Every method it calls stays as published.');
    return out;
  }
  // record
  const kind = methodKind(ctx, v.id);
  if (kind === 'model') {
    const m = ctx.models.find(x => x.id === v.id)!;
    const ds = ctx.datasets.find(d => d.id === m.dataset);
    const version = Number(v.version);
    const values = ds?.series[version - 1] ?? [];
    if (ds && values.length) {
      out.value = {milli: classicMilli(m.algorithm, values), dataset: ds.id, method: m.id, version, label: m.algorithm};
      out.seal = {dataset: ds.id, revisions: ds.series, pinned: version, added: false};
    }
    out.changes.push(`Run ${ctx.nextRun} is recorded: ${m.id} on ${m.dataset} v${v.version || '…'}, with your address as the runner.`);
    const same = ctx.runs.find(r => r.kind === 'run' && r.method === m.id && String(r.version) === v.version);
    if (same) out.changes.push(`Run ${same.id} already records this combination (${formatMilli(same.milli)}). A second run is allowed and must match it.`);
    out.unchanged.push(`${m.id} and ${m.dataset} are unchanged.`, ...(ds ? keep(ds.id).slice(0, 2) : []));
  } else if (kind === 'compute') {
    const m = ctx.computeMethods.find(x => x.id === v.id)!;
    const ds = ctx.datasets.find(d => d.id === m.dataset);
    try {
      const {defs, data} = computeDefs(ctx);
      out.value = {milli: calculateProgram(m.id, defs, data).milli, dataset: m.dataset, method: m.id, version: m.version, label: 'composed'};
    } catch (err) { out.valueError = (err as Error).message; }
    if (ds) out.seal = {dataset: ds.id, revisions: ds.series, pinned: m.version, added: false};
    out.changes.push(`Composed run ${ctx.nextComputeRun} is recorded: ${m.id} on ${m.dataset} v${m.version}, with your address as the runner.`);
    out.unchanged.push(`${m.id}, its dependencies and ${m.dataset} are unchanged.`);
  }
  return out;
}
