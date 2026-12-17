import 'server-only';
import {getComputeDrift, getComputeMethod, getComputeOperators, getComputeRun, getConfig, getDataset, getDrift, getRun} from '@/lib/gno/server';
import {formulaFor} from '@/lib/format';
import {infixProgram} from '@/lib/compute';
import type {ComputeDrift, ComputeMethod, ComputeOperator, ComputeRun, Dataset, DiscoveryItem, Drift, Graph, Model, Run} from '@/lib/gno/types';
import type {RecordData} from '@/components/record/ResultRecord';
import {computeRunEvent, datasetEvents, graphOrNull, loadRevisionDetail, loadRevisions, modelEvent, runEvent, type RevisionDetail} from './core';

export type Loaded<T> = {status: 'ok'; data: T} | {status: 'not-found'} | {status: 'wrong-chain'; configured: string} | {status: 'unavailable'; error: string};

export async function chainCheck(chain: string): Promise<{ok: true; configured: string} | {ok: false; result: Loaded<never>}> {
  const config = await getConfig();
  if (!config.ok) return {ok: false, result: {status: 'unavailable', error: config.error}};
  if (config.data.chain !== chain) return {ok: false, result: {status: 'wrong-chain', configured: config.data.chain}};
  return {ok: true, configured: config.data.chain};
}

export interface ClassicRecordPage {
  chain: string;
  realm: string;
  height: number;
  readAt: number;
  run: Run;
  model: Model;
  parent: Model | null;
  dataset: Dataset;
  revisions: number[][];
  pinned: RevisionDetail | null;
  latest: RevisionDetail | null;
  event: DiscoveryItem | null;
  revisionEvent: DiscoveryItem | null;
  modelEvent: DiscoveryItem | null;
  record: RecordData;
  since: {laterRevisions: number; sameMethodNow: Run | null; forksOnLater: {run: Run; model: Model}[]};
  gnoweb: {run: string; dataset: string} | null;
  indexed: boolean;
  /** The same method on the latest revision, computed live by the realm; null on realms without drift reads. */
  drift: Drift | null;
}

export async function loadClassicRecord(chain: string, id: number): Promise<Loaded<ClassicRecordPage>> {
  const check = await chainCheck(chain);
  if (!check.ok) return check.result;
  const read = await getRun(id);
  if (!read.ok && read.status === 404) return {status: 'not-found'};
  // The live graph can still answer when the individual run lookup fails.
  const fallback = read.ok ? null : await graphOrNull();
  const graphRecord = fallback?.chain === chain ? fallback : null;
  const run = read.ok ? read.data.item : graphRecord?.runs.find(item => item.id === id);
  const model = read.ok ? read.data.related.find(r => r.kind === 'model')?.item
    : graphRecord?.models.find(item => item.id === run?.model);
  const dataset = read.ok ? read.data.related.find(r => r.kind === 'dataset')?.item
    : graphRecord?.datasets.find(item => item.id === model?.dataset);
  const height = read.ok ? read.data.height : graphRecord?.height;
  const realm = read.ok ? read.data.realm : graphRecord?.realms.model;
  if (!run || !model || !dataset || !height || !realm) {
    return {status: 'unavailable', error: read.ok ? 'The run’s method or dataset could not be read.' : read.error};
  }
  const [revisions, pinned, latest, event, dsEvents, mEvent, graph, config, parentRead, driftRead] = await Promise.all([
    loadRevisions(dataset.id, dataset.latest, height),
    loadRevisionDetail(dataset.id, run.version, height),
    dataset.latest !== run.version ? loadRevisionDetail(dataset.id, dataset.latest, height) : Promise.resolve(null),
    runEvent(run), datasetEvents(dataset.id), modelEvent(model.id), graphOrNull(), getConfig(),
    model.parent ? import('@/lib/gno/server').then(m => m.getModel(model.parent!)) : Promise.resolve(null),
    dataset.latest !== run.version ? getDrift(run.id) : Promise.resolve(null),
  ]);
  const parent = parentRead && parentRead.ok ? parentRead.data.item : null;
  const runs = graph?.runs ?? [];
  const models = graph?.models ?? [];
  const sameMethodNow = runs.find(r => r.model === model.id && r.version === dataset.latest && r.id !== run.id) ?? null;
  const forksOnLater = runs.filter(r => r.version > run.version && r.model !== model.id).flatMap(r => {
    const m = models.find(x => x.id === r.model);
    return m && m.dataset === dataset.id ? [{run: r, model: m}] : [];
  }).slice(0, 4);
  const record: RecordData = {
    kind: 'run', id: run.id, chain, dataset: dataset.id, method: model.id, methodLabel: model.algorithm, milli: run.milli,
    unit: pinned?.unit ?? null, formula: formulaFor(model.algorithm, revisions[run.version - 1] ?? []), pinned: run.version, revisions,
    runner: run.runner, block: event?.height ?? null, isFork: Boolean(model.parent),
  };
  const base = config.ok ? config.data.modelURL : null;
  return {status: 'ok', data: {
    chain, realm, height, readAt: read.readAt, run, model, parent, dataset, revisions, pinned, latest, event,
    revisionEvent: dsEvents?.find(e => e.version === run.version) ?? null, modelEvent: mEvent, record,
    since: {laterRevisions: dataset.latest - run.version, sameMethodNow, forksOnLater},
    gnoweb: base && config.ok ? {run: `${base}:api-v1/run/${run.id}/detail`, dataset: `${config.data.datasetURL}:api-v1/${dataset.id}/${run.version}`} : null,
    indexed: dsEvents != null,
    drift: driftRead?.ok ? driftRead.data : null,
  }};
}

export interface ComposedRecordPage {
  chain: string;
  height: number;
  readAt: number;
  run: ComputeRun;
  method: ComputeMethod;
  /** The method and every dependency, depth-first, each with its pinned input. */
  methods: ComputeMethod[];
  inputs: Map<string, RevisionDetail>;
  datasetLatest: Map<string, Dataset>;
  revisions: number[][];
  event: DiscoveryItem | null;
  record: RecordData;
  drift: ComputeDrift | null;
  /** Realm operators the program calls, with the realm that registered each. */
  operators: ComputeOperator[];
}

export async function loadComposedRecord(chain: string, id: number): Promise<Loaded<ComposedRecordPage>> {
  const check = await chainCheck(chain);
  if (!check.ok) return check.result;
  const read = await getComputeRun(id);
  if (!read.ok) return read.status === 404 ? {status: 'not-found'} : {status: 'unavailable', error: read.error};
  const run = read.data.item;
  const loaded = await loadMethodTree(run.method);
  if (!loaded) return {status: 'unavailable', error: 'The composed method or one of its dependencies could not be read.'};
  const {methods, inputs, datasetLatest, height} = loaded;
  const method = methods[0];
  const ds = datasetLatest.get(method.dataset);
  const revisions = ds ? await loadRevisions(ds.id, ds.latest, height) : [];
  const used = new Set(methods.flatMap(m => m.operators ?? []));
  const [event, driftRead, operators] = await Promise.all([computeRunEvent(run), getComputeDrift(method.id), used.size ? loadOperators(used) : Promise.resolve([])]);
  const record: RecordData = {
    kind: 'compute-run', id: run.id, chain, dataset: method.dataset, method: method.id, methodLabel: 'composed', milli: run.milli,
    unit: method.unit.startsWith('unit:') ? method.unit.slice(5) : method.unit === '1' ? '1' : null,
    formula: infixProgram(method.program), pinned: method.version, revisions, runner: run.runner, block: event?.height ?? null,
    isFork: Boolean(method.parent),
  };
  return {status: 'ok', data: {chain, height, readAt: read.readAt, run, method, methods, inputs, datasetLatest, revisions, event, record,
    drift: driftRead.ok ? driftRead.data : null, operators}};
}

/** Registered operators with the given names (bounded: four pages of the registry). */
async function loadOperators(names: Set<string>): Promise<ComputeOperator[]> {
  const found: ComputeOperator[] = [];
  for (let offset = 0, page = 0; page < 4; page++) {
    const r = await getComputeOperators(offset);
    if (!r.ok) break;
    found.push(...r.data.items.filter(o => names.has(o.name)));
    offset += r.data.items.length;
    if (!r.data.items.length || offset >= r.data.total || found.length === names.size) break;
  }
  return found;
}

/** Resolve a compute method and its dependencies (bounded: depth 4, 24 methods), with pinned inputs. */
export async function loadMethodTree(root: string) {
  const methods: ComputeMethod[] = [];
  const seen = new Set<string>();
  const queue = [root];
  while (queue.length && methods.length < 24) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const r = await getComputeMethod(id);
    if (!r.ok) return null;
    methods.push(r.data.item);
    queue.push(...r.data.item.dependencies);
  }
  const graph = await graphOrNull();
  const height = graph?.height ?? 0;
  const datasetLatest = new Map<string, Dataset>();
  await Promise.all([...new Set(methods.map(m => m.dataset))].map(async id => {
    const d = await getDataset(id);
    if (d.ok) datasetLatest.set(id, d.data.item);
  }));
  const inputs = new Map<string, RevisionDetail>();
  await Promise.all([...new Set(methods.map(m => `${m.dataset}/${m.version}`))].map(async key => {
    const [id, v] = key.split('/');
    const detail = await loadRevisionDetail(id, Number(v), height);
    if (detail) inputs.set(key, detail);
  }));
  return {methods, inputs, datasetLatest, height};
}

export type {Graph};
