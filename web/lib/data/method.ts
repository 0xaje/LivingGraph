import 'server-only';
import {getConfig, getModel, getDataset} from '@/lib/gno/server';
import type {ComputeMethod, Dataset, Model} from '@/lib/gno/types';
import {chainCheck, loadMethodTree, type Loaded} from './record';
import {loadRevisions, modelEvent, type RevisionDetail} from './core';
import {loadLibrary, recordRows, type RecordRow} from './library';

export interface MethodPage {
  chain: string;
  height: number;
  realm: string;
  model: Model;
  dataset: Dataset | null;
  /** Classic methods on the same dataset: the fork tree and the matrix rows. */
  family: Model[];
  runs: RecordRow[];
  datasetRuns: RecordRow[];
  revisions: number[][];
  block: number | null;
  hash: string | null;
  gnoweb: string | null;
}

export async function loadMethodPage(chain: string, id: string): Promise<Loaded<MethodPage>> {
  const check = await chainCheck(chain);
  if (!check.ok) return check.result;
  const read = await getModel(id);
  if (!read.ok) return read.status === 404 || read.status === 400 ? {status: 'not-found'} : {status: 'unavailable', error: read.error};
  const model = read.data.item;
  // The read service returns no related objects for models, so read the dataset directly.
  let dataset = (read.data.related.find(r => r.kind === 'dataset')?.item as Dataset | undefined) ?? null;
  if (!dataset) { const ds = await getDataset(model.dataset); dataset = ds.ok ? ds.data.item : null; }
  const [lib, event, config, revisions] = await Promise.all([
    loadLibrary(), modelEvent(id), getConfig(), dataset ? loadRevisions(dataset.id, dataset.latest, read.data.height) : Promise.resolve([]),
  ]);
  const rows = lib ? recordRows(lib) : [];
  return {status: 'ok', data: {
    chain, height: read.data.height, realm: read.data.realm, model, dataset,
    family: lib?.models.filter(m => m.dataset === model.dataset) ?? [model],
    runs: rows.filter(r => r.kind === 'run' && r.method === id),
    datasetRuns: rows.filter(r => r.kind === 'run' && r.dataset === model.dataset),
    revisions, block: event?.height ?? null, hash: event?.hash ?? null,
    gnoweb: config.ok ? `${config.data.modelURL}:api-v1/model/${id}/detail` : null,
  }};
}

export interface ComposedMethodPage {
  chain: string;
  height: number;
  method: ComputeMethod;
  methods: ComputeMethod[];
  inputs: Map<string, RevisionDetail>;
  datasetLatest: Map<string, Dataset>;
  forks: ComputeMethod[];
  dependents: ComputeMethod[];
  runs: RecordRow[];
  revisions: number[][];
  block: number | null;
  hash: string | null;
}

export async function loadComposedMethodPage(chain: string, id: string): Promise<Loaded<ComposedMethodPage>> {
  const check = await chainCheck(chain);
  if (!check.ok) return check.result;
  const tree = await loadMethodTree(id);
  if (!tree) {
    const probe = await import('@/lib/gno/server').then(m => m.getComputeMethod(id));
    return !probe.ok && (probe.status === 404 || probe.status === 400) ? {status: 'not-found'} : {status: 'unavailable', error: 'The composed method or one of its dependencies could not be read.'};
  }
  const method = tree.methods[0];
  const [lib, event] = await Promise.all([loadLibrary(), modelEvent(id, 'compute-method')]);
  const ds = tree.datasetLatest.get(method.dataset);
  const revisions = ds ? await loadRevisions(ds.id, ds.latest, tree.height) : [];
  return {status: 'ok', data: {
    chain, ...tree, method,
    forks: lib?.computeMethods.filter(m => m.parent === id) ?? [],
    dependents: lib?.computeMethods.filter(m => m.dependencies.includes(id)) ?? [],
    runs: lib ? recordRows(lib).filter(r => r.kind === 'compute-run' && r.method === id) : [],
    revisions, block: event?.height ?? null, hash: event?.hash ?? null,
  }};
}
