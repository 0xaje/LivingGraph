import 'server-only';
import {caseFor} from '@/lib/cases';
import {classicMilli} from '@/lib/compute';
import {formulaFor} from '@/lib/format';
import type {RecordData} from '@/components/record/ResultRecord';
import type {Graph, Run} from '@/lib/gno/types';
import {discover, graphOrNull, indexStatus, loadComputeMethods, loadComputeRuns, loadRevisions, loadTotals, modelFor, replayLatest, runEvent} from './core';

export interface TryCombo {
  key: string;
  revision: number;
  method: string;
  milli: number;
  formula: string;
  runId: number | null;
  recorded: boolean;
  matches: boolean | null;
}

export interface StoryStep { when: string; block: number | null; title: string; body: string; stage: number }

export interface TickerItem { kind: 'dataset' | 'method' | 'fork' | 'run' | 'replay' | 'composed'; label: string; value: string; href: string }

export interface HomeData {
  chain: string;
  height: number;
  readAt: number;
  hero: RecordData | null;
  heroLatest: {id: number; milli: number; revision: number} | null;
  heroFork: {method: string; milli: number; revision: number; href: string} | null;
  tryIt: {dataset: string; revisions: {version: number; values: number[]; label: string}[]; methods: {id: string; label: string; author: string; fork: boolean}[]; combos: TryCombo[]; seals: number[][]} | null;
  stats: {datasets: number; methods: number; runs: number; matched: number; replayed: number};
  ticker: TickerItem[];
  recent: (RecordData & {matches: boolean | null})[];
  story: {steps: StoryStep[]; real: boolean} | null;
  latestRunId: number;
}

function runRecord(graph: Graph, run: Run, revisions: number[][], block: number | null): RecordData {
  const model = modelFor(graph, run.model);
  const values = revisions[run.version - 1] ?? [];
  return {
    kind: 'run', id: run.id, chain: graph.chain, dataset: model?.dataset ?? '—', method: run.model,
    methodLabel: model?.algorithm ?? 'method', milli: run.milli, formula: model ? formulaFor(model.algorithm, values) : '',
    pinned: run.version, revisions, runner: run.runner, block, isFork: Boolean(model?.parent),
  };
}

export async function loadHome(): Promise<HomeData | null> {
  const graph = await graphOrNull();
  if (!graph) return null;
  const readAt = Date.now();
  const featured = caseFor(graph.chain);
  const [totals, replays, index, compute, computeRuns] = await Promise.all([
    loadTotals(graph), replayLatest(graph), indexStatus(), loadComputeMethods(), loadComputeRuns(),
  ]);

  // Seals for every dataset that appears in the recent runs and the featured case.
  const datasetIds = new Set<string>(graph.runs.slice(0, 3).map(r => modelFor(graph, r.model)?.dataset).filter(Boolean) as string[]);
  if (featured) datasetIds.add(featured.dataset);
  const revisionsBy = new Map<string, number[][]>();
  await Promise.all([...datasetIds].map(async id => {
    const ds = graph.datasets.find(d => d.id === id);
    if (ds) revisionsBy.set(id, await loadRevisions(id, ds.latest, graph.height));
  }));

  const recentRuns = graph.runs.slice(0, 3);
  const recentEvents = await Promise.all(recentRuns.map(r => runEvent(r)));
  const recent = recentRuns.map((run, i) => {
    const model = modelFor(graph, run.model);
    return {...runRecord(graph, run, revisionsBy.get(model?.dataset ?? '') ?? [], recentEvents[i]?.height ?? null),
      matches: replays.get(run.id)?.matches ?? null};
  });

  let hero: RecordData | null = null;
  let heroLatest: HomeData['heroLatest'] = null;
  let heroFork: HomeData['heroFork'] = null;
  let tryIt: HomeData['tryIt'] = null;
  let story: HomeData['story'] = null;
  const seals = featured ? revisionsBy.get(featured.dataset) ?? [] : [];
  const byId = new Map(graph.runs.map(r => [r.id, r]));
  if (featured && seals.length) {
    const heroRun = byId.get(featured.hero);
    if (heroRun) hero = runRecord(graph, heroRun, seals, (await runEvent(heroRun))?.height ?? null);
    const latest = graph.runs.find(r => r.model === featured.baseline && r.id !== featured.hero);
    if (latest) heroLatest = {id: latest.id, milli: latest.milli, revision: latest.version};
    const forkRun = graph.runs.find(r => r.model === featured.fork);
    if (forkRun) heroFork = {method: featured.fork, milli: forkRun.milli, revision: forkRun.version, href: `/r/${graph.chain}/${forkRun.id}`};

    const baseline = modelFor(graph, featured.baseline);
    const fork = modelFor(graph, featured.fork);
    if (baseline && fork) {
      const owners = new Map<string, string>();
      const combos: TryCombo[] = [];
      for (const revision of featured.revisions) {
        const values = seals[revision - 1] ?? [];
        for (const m of [baseline, fork]) {
          const runId = featured.runs[`${revision}:${m.id}`] ?? null;
          const run = runId ? byId.get(runId) : undefined;
          const recorded = Boolean(run && run.model === m.id && run.version === revision);
          const milli = recorded ? run!.milli : values.length ? classicMilli(m.algorithm, values) : 0;
          combos.push({key: `${revision}:${m.id}`, revision, method: m.id, milli, formula: formulaFor(m.algorithm, values),
            runId: recorded ? run!.id : null, recorded, matches: recorded ? replays.get(run!.id)?.matches ?? null : null});
        }
        owners.set(baseline.id, baseline.owner); owners.set(fork.id, fork.owner);
      }
      tryIt = {
        dataset: featured.dataset,
        revisions: featured.revisions.map((v, i) => ({version: v, values: seals[v - 1] ?? [], label: i === 0 ? 'original' : 'corrected'})),
        methods: [baseline, fork].map(m => ({id: m.id, label: m.algorithm === 'mean' ? 'Mean' : 'Peak', author: m.owner, fork: Boolean(m.parent)})),
        combos, seals,
      };
    }

    // The six moments: real blocks from the evidence index when it has them, otherwise an illustrative path.
    const [dsEvents, runEvents, modelEvents] = await Promise.all([discover('dataset', featured.dataset), discover('run', featured.dataset), discover('model', featured.dataset)]);
    const find = (items: typeof dsEvents, pred: (i: NonNullable<typeof dsEvents>[number]) => boolean) => items?.find(pred)?.height ?? null;
    const v1 = find(dsEvents, i => i.version === featured.revisions[0]);
    const v2 = find(dsEvents, i => i.version === featured.revisions[1]);
    const r1 = find(runEvents, i => i.id === String(featured.runs[`${featured.revisions[0]}:${featured.baseline}`]));
    const r2 = find(runEvents, i => i.id === String(featured.runs[`${featured.revisions[1]}:${featured.baseline}`]));
    const fk = find(modelEvents, i => i.id === featured.fork);
    const real = [v1, v2, r1, r2, fk].every(b => b != null);
    const fmt = (b: number | null, fallback: string) => real && b != null ? `Block ${b}` : fallback;
    const c = (k: string) => tryIt?.combos.find(x => x.key === k);
    const v1Values = seals[featured.revisions[0] - 1]?.join(', ') ?? '';
    const v2Values = seals[featured.revisions[1] - 1]?.join(', ') ?? '';
    const m1 = c(`${featured.revisions[0]}:${featured.baseline}`);
    const m2 = c(`${featured.revisions[1]}:${featured.baseline}`);
    const p2 = c(`${featured.revisions[1]}:${featured.fork}`);
    const f = (milli?: number) => milli == null ? '—' : (milli / 1000).toFixed(3);
    story = {real, steps: [
      {when: fmt(v1, 'Step 1'), block: v1, stage: 1, title: `${featured.dataset} v${featured.revisions[0]} is published`, body: `Observations ${v1Values}. The first ring.`},
      {when: fmt(r1, 'Step 2'), block: r1, stage: 2, title: `${featured.baseline} records a result`, body: `The method reads v${featured.revisions[0]} and records ${f(m1?.milli)}, pinned to v${featured.revisions[0]}.`},
      {when: fmt(v2, 'Step 3'), block: v2, stage: 3, title: 'The data is corrected', body: `Revision v${featured.revisions[1]} holds ${v2Values}. v${featured.revisions[0]} stays readable.`},
      {when: fmt(r2, 'Step 4'), block: r2, stage: 4, title: 'The latest result moves', body: `A new run of the same method reads v${featured.revisions[1]} and records ${f(m2?.milli)}.`},
      {when: fmt(fk, 'Step 5'), block: fk, stage: 5, title: `${featured.fork} forks the method`, body: `It names ${featured.baseline} as its parent and records ${f(p2?.milli)} on v${featured.revisions[1]}.`},
      {when: 'Today', block: null, stage: 6, title: `Anyone replays run ${m1?.runId ?? 1}`, body: `Gno re-reads v${featured.revisions[0]} and returns ${f(m1?.milli)}. The old answer is still explainable.`},
    ]};
  }

  const ticker: TickerItem[] = [
    ...graph.datasets.slice(0, 4).map(d => ({kind: 'dataset' as const, label: `dataset · ${d.id}`, value: `v${d.latest}`, href: `/d/${graph.chain}/${d.id}`})),
    ...graph.models.slice(0, 4).map(m => ({kind: m.parent ? 'fork' as const : 'method' as const, label: `${m.parent ? 'fork' : 'method'} · ${m.id}`, value: m.algorithm, href: `/m/${graph.chain}/${m.id}`})),
    ...compute.methods.slice(0, 2).map(m => ({kind: 'composed' as const, label: `composed · ${m.id}`, value: `v${m.version}`, href: `/c/${graph.chain}/${m.id}`})),
    ...graph.runs.slice(0, 5).map(r => ({kind: 'run' as const, label: `run ${r.id} · ${r.model} · v${r.version}`, value: (r.milli / 1000).toFixed(3), href: `/r/${graph.chain}/${r.id}`})),
    ...[...replays].filter(([, r]) => r.matches).slice(0, 2).map(([id]) => ({kind: 'replay' as const, label: `replay · run ${id}`, value: 'match', href: `/r/${graph.chain}/${id}`})),
  ];

  const replayed = replays.size;
  const matched = [...replays.values()].filter(r => r.matches).length;
  void index; void computeRuns;
  return {
    chain: graph.chain, height: graph.height, readAt, hero, heroLatest, heroFork, tryIt, recent, story, ticker,
    stats: {datasets: totals.datasets, methods: totals.models + totals.computeMethods, runs: totals.runs + totals.computeRuns, matched, replayed},
    latestRunId: graph.runs[0]?.id ?? 0,
  };
}
