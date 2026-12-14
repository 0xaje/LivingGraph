import 'server-only';
import {cache} from 'react';
import {
  getCollection, getComputeMethods, getComputeRun, getComputeReplay, getDiscovery, getGraph, getIndexStatus,
  getManifest, getReplay, getRevision,
} from '@/lib/gno/server';
import type {ComputeMethod, ComputeRun, Dataset, DiscoveryItem, Graph, IndexStatus, Model, Run} from '@/lib/gno/types';

const MAX_REVISIONS = 16;

/** All revisions of a dataset (bounded), oldest first. A missing revision yields an empty array. */
export const loadRevisions = cache(async (id: string, latest: number, height: number): Promise<number[][]> => {
  const count = Math.min(latest, MAX_REVISIONS);
  const first = latest - count + 1;
  const reads = await Promise.all(Array.from({length: count}, (_, i) => getRevision(id, first + i, height)));
  const pad: number[][] = Array.from({length: first - 1}, () => []);
  return [...pad, ...reads.map(r => r.ok ? r.data.values : [])];
});

export interface RevisionDetail {
  version: number;
  values: number[];
  unit: string | null;
  source: string | null;
  license: string | null;
  sha256: string | null;
  canonical: string | null;
  block: number | null;
  hash: string | null;
}

/** Revision values plus documentation and digest from the dataset manifest endpoint. */
export const loadRevisionDetail = cache(async (id: string, version: number, height: number): Promise<RevisionDetail | null> => {
  const [revision, manifest] = await Promise.all([getRevision(id, version, height), getManifest(id, version)]);
  if (!revision.ok) return null;
  const doc = manifest.ok ? manifest.data.input.documentation : null;
  return {
    version, values: revision.data.values,
    unit: doc?.unit ?? null, source: doc?.source ?? null, license: doc?.license ?? null,
    sha256: manifest.ok ? manifest.data.input.sha256 : null, canonical: manifest.ok ? manifest.data.input.canonical : null,
    block: null, hash: null,
  };
});

export const indexStatus = cache(async (): Promise<IndexStatus> => {
  const s = await getIndexStatus();
  return s.ok ? s.data : {state: 'disabled'};
});

/** Index events for an object family, newest first. Null when the index is unavailable. */
export const discover = cache(async (kind: string, q: string, owner = ''): Promise<DiscoveryItem[] | null> => {
  const result = await getDiscovery({kind, q, owner, limit: 50});
  return result.ok ? result.data.items : null;
});

/** Block and transaction that recorded a classic run, from the evidence index. */
export async function runEvent(run: Run): Promise<DiscoveryItem | null> {
  const items = await discover('run', run.model);
  return items?.find(i => i.kind === 'run' && i.id === String(run.id)) ?? null;
}
export async function computeRunEvent(run: ComputeRun): Promise<DiscoveryItem | null> {
  const items = await discover('compute-run', run.method);
  return items?.find(i => i.kind === 'compute-run' && i.id === String(run.id)) ?? null;
}
export async function datasetEvents(id: string): Promise<DiscoveryItem[] | null> {
  const items = await discover('dataset', id);
  return items ? items.filter(i => i.kind === 'dataset' && i.id === id) : null;
}
export async function modelEvent(id: string, kind: 'model' | 'compute-method' = 'model'): Promise<DiscoveryItem | null> {
  const items = await discover(kind, id);
  return items?.find(i => i.kind === kind && i.id === id) ?? null;
}

/** All compute methods (bounded to 5 pages of 20). */
export const loadComputeMethods = cache(async (): Promise<{methods: ComputeMethod[]; available: boolean}> => {
  const methods: ComputeMethod[] = [];
  for (let offset = 0; offset < 100; offset += 20) {
    const page = await getComputeMethods(offset);
    if (!page.ok) return {methods, available: offset > 0};
    methods.push(...page.data.item);
    if (page.data.item.length < 20) break;
  }
  return {methods, available: true};
});

/** Composed runs: from the index when available, else probed by ID (first 20). */
export const loadComputeRuns = cache(async (): Promise<ComputeRun[]> => {
  const indexed = await getDiscovery({kind: 'compute-run', limit: 50});
  if (indexed.ok && indexed.data.items.length) {
    const ids = indexed.data.items.map(i => Number(i.id)).slice(0, 20);
    const reads = await Promise.all(ids.map(id => getComputeRun(id)));
    return reads.flatMap(r => r.ok ? [r.data.item] : []);
  }
  const reads = await Promise.all(Array.from({length: 20}, (_, i) => getComputeRun(i + 1)));
  const runs: ComputeRun[] = [];
  for (const r of reads) { if (!r.ok) break; runs.push(r.data.item); }
  return runs.reverse();
});

/** Totals from collection pages (ceiling is the total count at the observed height). */
export const loadTotals = cache(async (graph: Graph) => {
  const [datasets, models, compute, computeRuns] = await Promise.all([
    getCollection<Dataset>('dataset'), getCollection<Model>('model'), loadComputeMethods(), loadComputeRuns(),
  ]);
  return {
    datasets: datasets.ok ? datasets.data.ceiling : graph.datasets.length,
    models: models.ok ? models.data.ceiling : graph.models.length,
    computeMethods: compute.methods.length,
    runs: graph.runs[0]?.id ?? 0,
    computeRuns: computeRuns.length ? Math.max(...computeRuns.map(r => r.id)) : 0,
    forks: graph.models.filter(m => m.parent).length + compute.methods.filter(m => m.parent).length,
  };
});

// Realm replays for the latest runs, shared across visitors for a minute per chain height.
const replayCache = new Map<string, {at: number; value: Promise<Map<number, {milli: number; matches: boolean}>>}>();
export function replayLatest(graph: Graph, limit = 12) {
  const key = `${graph.chain}:${graph.runs.slice(0, limit).map(r => r.id).join(',')}`;
  const hit = replayCache.get(key);
  if (hit && Date.now() - hit.at < 60000) return hit.value;
  const value = (async () => {
    const results = await Promise.all(graph.runs.slice(0, limit).map(async r => [r.id, await getReplay(r.id)] as const));
    return new Map(results.flatMap(([id, r]) => r.ok ? [[id, {milli: r.data.milli, matches: r.data.matches}] as const] : []));
  })();
  replayCache.set(key, {at: Date.now(), value});
  if (replayCache.size > 32) replayCache.delete(replayCache.keys().next().value!);
  return value;
}

export async function replayComputeRun(id: number) {
  const r = await getComputeReplay(id);
  return r.ok ? r.data.item : null;
}

export async function graphOrNull() {
  const g = await getGraph();
  return g.ok ? g.data : null;
}

export function modelFor(graph: Graph, id: string) {
  return graph.models.find(m => m.id === id) ?? null;
}
