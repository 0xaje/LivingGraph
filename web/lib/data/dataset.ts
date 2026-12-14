import 'server-only';
import {getConfig, getDataset} from '@/lib/gno/server';
import type {ComputeMethod, Dataset, Model} from '@/lib/gno/types';
import {chainCheck, type Loaded} from './record';
import {datasetEvents, loadRevisionDetail, type RevisionDetail} from './core';
import {loadLibrary, recordRows, type RecordRow} from './library';

export interface RevisionEntry extends RevisionDetail {
  count: number;
  sum: number;
  peak: number | null;
  author: string;
}

export interface DatasetPage {
  chain: string;
  height: number;
  realm: string;
  dataset: Dataset;
  revisions: RevisionEntry[];
  series: number[][];
  models: Model[];
  computeMethods: ComputeMethod[];
  runs: RecordRow[];
  indexed: boolean;
  gnoweb: string | null;
}

const MAX = 16;

export async function loadDatasetPage(chain: string, id: string): Promise<Loaded<DatasetPage>> {
  const check = await chainCheck(chain);
  if (!check.ok) return check.result;
  const read = await getDataset(id);
  if (!read.ok) return read.status === 404 || read.status === 400 ? {status: 'not-found'} : {status: 'unavailable', error: read.error};
  const dataset = read.data.item;
  const height = read.data.height;
  const first = Math.max(1, dataset.latest - MAX + 1);
  const [details, events, lib, config] = await Promise.all([
    Promise.all(Array.from({length: dataset.latest - first + 1}, (_, i) => loadRevisionDetail(id, first + i, height))),
    datasetEvents(id), loadLibrary(), getConfig(),
  ]);
  const revisions: RevisionEntry[] = details.flatMap(d => {
    if (!d) return [];
    const e = events?.find(x => x.version === d.version);
    return [{...d, block: e?.height ?? null, hash: e?.hash ?? null, count: d.values.length, sum: d.values.reduce((s, v) => s + v, 0),
      peak: d.values.length ? Math.max(...d.values) : null, author: e?.owner ?? dataset.owner}];
  });
  const series: number[][] = Array.from({length: dataset.latest}, (_, i) => revisions.find(r => r.version === i + 1)?.values ?? []);
  return {status: 'ok', data: {
    chain, height, realm: read.data.realm, dataset, revisions, series,
    models: lib?.models.filter(m => m.dataset === id) ?? [],
    computeMethods: lib?.computeMethods.filter(m => m.dataset === id) ?? [],
    runs: lib ? recordRows(lib).filter(r => r.dataset === id) : [],
    indexed: events != null,
    gnoweb: config.ok ? `${config.data.datasetURL}:api-v1/${id}/${dataset.latest}` : null,
  }};
}
