import 'server-only';
import {cache} from 'react';
import {getCollection, getConfig, getGraph, getManifest} from '@/lib/gno/server';
import type {ComputeMethod, ComputeRun, Dataset, DiscoveryItem, Graph, Model, Run} from '@/lib/gno/types';
import {infixProgram} from '@/lib/compute';
import {nodeKey, type AtlasData, type AtlasNode} from '@/lib/atlas';
import {discover, indexStatus, loadComputeMethods, loadComputeRuns, loadRevisions, replayLatest} from './core';

// The library: every object the read service can page, bounded so one request never walks a whole chain.
export const PAGE = 20;
export const MAX_PAGES = 5;

async function pageAll<T>(kind: 'dataset' | 'model' | 'run'): Promise<{items: T[]; total: number; truncated: boolean} | null> {
  const first = await getCollection<T>(kind, 0, 0);
  if (!first.ok) return null;
  const items = [...first.data.items];
  const ceiling = first.data.ceiling;
  let next = first.data.nextOffset;
  let pages = 1;
  while (next != null && pages < MAX_PAGES) {
    const page = await getCollection<T>(kind, next, ceiling);
    if (!page.ok) break;
    items.push(...page.data.items);
    next = page.data.nextOffset;
    pages++;
  }
  return {items, total: ceiling, truncated: next != null};
}

export interface Library {
  chain: string;
  height: number;
  realms: Graph['realms'];
  datasets: Dataset[];
  models: Model[];
  runs: Run[];
  computeMethods: ComputeMethod[];
  computeRuns: ComputeRun[];
  totals: {datasets: number; models: number; runs: number};
  truncated: boolean;
  /** Block heights from the evidence index, keyed "kind:id". Empty when the index is off. */
  blocks: Map<string, {height: number; hash: string; version: number}>;
  indexed: boolean;
  replays: Map<number, {milli: number; matches: boolean}>;
}

export const loadLibrary = cache(async (): Promise<Library | null> => {
  const graph = await getGraph();
  if (!graph.ok) return null;
  const [datasets, models, runs, compute, computeRuns, status] = await Promise.all([
    pageAll<Dataset>('dataset'), pageAll<Model>('model'), pageAll<Run>('run'), loadComputeMethods(), loadComputeRuns(), indexStatus(),
  ]);
  const g = graph.data;
  const blocks = new Map<string, {height: number; hash: string; version: number}>();
  const indexed = status.state !== 'disabled';
  if (indexed) {
    const families = await Promise.all(['dataset', 'model', 'run', 'compute-method', 'compute-run'].map(k => discover(k, '')));
    for (const items of families) for (const i of items ?? []) {
      const key = i.kind === 'dataset' ? `dataset:${i.id}:${i.version}` : `${i.kind}:${i.id}`;
      if (!blocks.has(key)) blocks.set(key, {height: i.height, hash: i.hash, version: i.version});
    }
  }
  const replays = await replayLatest(g, 20);
  return {
    chain: g.chain, height: g.height, realms: g.realms,
    datasets: datasets?.items ?? g.datasets, models: models?.items ?? g.models, runs: runs?.items ?? g.runs,
    computeMethods: compute.methods, computeRuns,
    totals: {datasets: datasets?.total ?? g.datasets.length, models: models?.total ?? g.models.length, runs: runs?.total ?? g.runs.length},
    truncated: Boolean(datasets?.truncated || models?.truncated || runs?.truncated),
    blocks, indexed, replays,
  };
});

/** Revision series for every dataset in the library (bounded per dataset). */
export async function libraryRevisions(lib: Library): Promise<Map<string, number[][]>> {
  const entries = await Promise.all(lib.datasets.slice(0, 40).map(async d => [d.id, await loadRevisions(d.id, d.latest, lib.height)] as const));
  return new Map(entries);
}

export type {DiscoveryItem};

export interface RecordRow {
  kind: 'run' | 'compute-run';
  id: number;
  chain: string;
  dataset: string;
  method: string;
  methodLabel: string;
  version: number;
  milli: number;
  runner: string;
  block: number | null;
  hash: string | null;
  replay: 'match' | 'mismatch' | 'unchecked';
  isFork: boolean;
  formula: string;
}

/** Classic and composed runs as one list, newest first within each family. */
export function recordRows(lib: Library): RecordRow[] {
  const models = new Map(lib.models.map(m => [m.id, m]));
  const methods = new Map(lib.computeMethods.map(m => [m.id, m]));
  const classic: RecordRow[] = lib.runs.map(r => {
    const m = models.get(r.model);
    const block = lib.blocks.get(`run:${r.id}`);
    const replay = lib.replays.get(r.id);
    return {
      kind: 'run', id: r.id, chain: lib.chain, dataset: m?.dataset ?? '—', method: r.model, methodLabel: m?.algorithm ?? 'method',
      version: r.version, milli: r.milli, runner: r.runner, block: block?.height ?? null, hash: block?.hash ?? null,
      replay: replay ? (replay.matches ? 'match' : 'mismatch') : 'unchecked', isFork: Boolean(m?.parent), formula: `${m?.algorithm ?? 'method'} of ${m?.dataset ?? '—'} v${r.version}`,
    };
  });
  const composed: RecordRow[] = lib.computeRuns.map(r => {
    const m = methods.get(r.method);
    const block = lib.blocks.get(`compute-run:${r.id}`);
    return {
      kind: 'compute-run', id: r.id, chain: lib.chain, dataset: m?.dataset ?? '—', method: r.method, methodLabel: 'composed',
      version: m?.version ?? 0, milli: r.milli, runner: r.runner, block: block?.height ?? null, hash: block?.hash ?? null,
      replay: 'unchecked', isFork: Boolean(m?.parent), formula: m ? infixProgram(m.program) : 'composed method',
    };
  });
  return [...classic, ...composed].sort((a, b) => (b.block ?? 0) - (a.block ?? 0) || b.id - a.id);
}

/** The atlas payload: every loaded object as a node with its upstream links. */
export async function loadAtlas(): Promise<AtlasData | null> {
  const lib = await loadLibrary();
  if (!lib) return null;
  const revisions = await libraryRevisions(lib);
  const chain = lib.chain;
  const nodes: AtlasNode[] = [];
  for (const d of lib.datasets) {
    const v = lib.blocks.get(`dataset:${d.id}:${d.latest}`);
    nodes.push({key: nodeKey('dataset', d.id), kind: 'dataset', family: 'dataset', id: d.id, label: d.id, sub: `${d.latest} revision${d.latest === 1 ? '' : 's'}`,
      owner: d.owner, dataset: d.id, version: d.latest, milli: null, method: null, parent: null, isFork: false, block: v?.height ?? null, hash: v?.hash ?? null,
      href: `/d/${chain}/${d.id}`, from: [], replay: null});
  }
  for (const m of lib.models) {
    const e = lib.blocks.get(`model:${m.id}`);
    nodes.push({key: nodeKey('model', m.id), kind: 'method', family: 'model', id: m.id, label: m.id, sub: m.parent ? `${m.algorithm} · fork of ${m.parent}` : m.algorithm,
      owner: m.owner, dataset: m.dataset, version: null, milli: null, method: m.id, parent: m.parent, isFork: Boolean(m.parent), block: e?.height ?? null, hash: e?.hash ?? null,
      href: `/m/${chain}/${m.id}`, from: [nodeKey('dataset', m.dataset)], replay: null});
  }
  for (const m of lib.computeMethods) {
    const e = lib.blocks.get(`compute-method:${m.id}`);
    nodes.push({key: nodeKey('compute-method', m.id), kind: 'method', family: 'compute-method', id: m.id, label: m.id,
      sub: `composed · ${infixProgram(m.program)}`, owner: m.owner, dataset: m.dataset, version: m.version, milli: null, method: m.id, parent: m.parent,
      isFork: Boolean(m.parent), block: e?.height ?? null, hash: e?.hash ?? null, href: `/c/${chain}/${m.id}`,
      from: [nodeKey('dataset', m.dataset), ...m.dependencies.map(dep => nodeKey('compute-method', dep))], replay: null});
  }
  for (const r of recordRows(lib)) {
    const family = r.kind;
    nodes.push({key: nodeKey(family, r.id), kind: 'run', family, id: String(r.id), label: `${family === 'run' ? 'Run' : 'Composed'} ${r.id}`,
      sub: `${r.method} · v${r.version}`, owner: r.runner, dataset: r.dataset, version: r.version, milli: r.milli, method: r.method, parent: null,
      isFork: r.isFork, block: r.block, hash: r.hash, href: family === 'run' ? `/r/${chain}/${r.id}` : `/cr/${chain}/${r.id}`,
      from: [nodeKey(family === 'run' ? 'model' : 'compute-method', r.method)], replay: family === 'run' ? r.replay : 'unchecked'});
  }
  return {chain, height: lib.height, nodes, revisions: Object.fromEntries(revisions), truncated: lib.truncated, indexed: lib.indexed, totals: lib.totals};
}

export interface ContributeContext {
  chain: string;
  height: number;
  deployment: {chain: string; realms: {dataset: string; model: string; compute?: string}};
  datasets: {id: string; owner: string; latest: number; series: number[][]; units: (string | null)[]}[];
  models: {id: string; owner: string; dataset: string; algorithm: 'mean' | 'peak'; parent: string | null}[];
  computeMethods: {id: string; owner: string; dataset: string; version: number; program: string; unit: string; parent: string | null}[];
  runs: {kind: 'run' | 'compute-run'; id: number; method: string; dataset: string; version: number; milli: number}[];
  nextRun: number;
  nextComputeRun: number;
}

/** What the contribute flow checks against: the live deployment and every loaded object. */
export async function loadContributeContext(): Promise<ContributeContext | null> {
  const [lib, config] = await Promise.all([loadLibrary(), getConfig()]);
  if (!lib || !config.ok) return null;
  const revisions = await libraryRevisions(lib);
  // Units per revision, from each revision's manifest (bounded: 40 datasets, latest 16 revisions each).
  const units = new Map(await Promise.all(lib.datasets.slice(0, 40).map(async d => {
    const first = Math.max(1, d.latest - 15);
    const docs = await Promise.all(Array.from({length: d.latest - first + 1}, (_, i) => getManifest(d.id, first + i)));
    const list: (string | null)[] = Array.from({length: d.latest}, () => null);
    docs.forEach((m, i) => { list[first - 1 + i] = m.ok ? m.data.input.documentation.unit : null; });
    return [d.id, list] as const;
  })));
  const rows = recordRows(lib);
  return {
    chain: lib.chain, height: lib.height,
    deployment: {chain: config.data.chain, realms: {...config.data.realms, ...(config.data.compute ? {compute: config.data.compute.realm} : {})}},
    datasets: lib.datasets.map(d => ({id: d.id, owner: d.owner, latest: d.latest, series: revisions.get(d.id) ?? [],
      units: units.get(d.id) ?? []})),
    models: lib.models,
    computeMethods: lib.computeMethods.map(m => ({id: m.id, owner: m.owner, dataset: m.dataset, version: m.version, program: m.program, unit: m.unit, parent: m.parent})),
    runs: rows.map(r => ({kind: r.kind, id: r.id, method: r.method, dataset: r.dataset, version: r.version, milli: r.milli})),
    nextRun: lib.totals.runs + 1,
    nextComputeRun: (lib.computeRuns.length ? Math.max(...lib.computeRuns.map(r => r.id)) : 0) + 1,
  };
}

export interface Profile {
  chain: string;
  height: number;
  address: string;
  datasets: {id: string; latest: number; series: number[][]}[];
  methods: {kind: 'model' | 'compute-method'; id: string; dataset: string; what: string; parent: string | null}[];
  runs: RecordRow[];
  revisions: Record<string, number[][]>;
}

/** Everything an address owns or recorded, among the loaded objects. */
export async function loadProfile(address: string): Promise<Profile | null> {
  const lib = await loadLibrary();
  if (!lib) return null;
  const revisions = await libraryRevisions(lib);
  const datasets = lib.datasets.filter(d => d.owner === address).map(d => ({id: d.id, latest: d.latest, series: revisions.get(d.id) ?? []}));
  const methods = [
    ...lib.models.filter(m => m.owner === address).map(m => ({kind: 'model' as const, id: m.id, dataset: m.dataset, what: m.algorithm, parent: m.parent})),
    ...lib.computeMethods.filter(m => m.owner === address).map(m => ({kind: 'compute-method' as const, id: m.id, dataset: m.dataset, what: `composed · ${infixProgram(m.program)}`, parent: m.parent})),
  ];
  const runs = recordRows(lib).filter(r => r.runner === address);
  const used = new Set([...runs.map(r => r.dataset), ...datasets.map(d => d.id)]);
  return {chain: lib.chain, height: lib.height, address, datasets, methods, runs,
    revisions: Object.fromEntries([...revisions].filter(([k]) => used.has(k)))};
}
