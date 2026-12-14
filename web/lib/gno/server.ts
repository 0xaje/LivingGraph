import 'server-only';
import {cache} from 'react';
import {endpoints, proxiedPaths} from './endpoints';
import type {
  ApiResult, ComputeDrift, ComputeMethod, ComputeOperators, ComputeRead, Drift, ComputeReplay, ComputeRun, Config, DatasetManifest, Discovery, Graph,
  IndexStatus, ObjectRead, Ready, Receipt, Replay, Revision, Dataset, Model, Run, Collection,
} from './types';

// The Next.js server reads the LivingGraph read service, which owns the RPC, realm and index guarantees.
export const API_BASE = (process.env.LIVINGGRAPH_API_URL ?? 'http://127.0.0.1:4173').replace(/\/$/, '');

/** Rewrite a browser-facing /api path to the read-service path. */
export function upstreamPath(path: string): string {
  const [pathname, query] = path.split('?');
  const key = pathname.replace(/^\/api\//, '');
  const target = proxiedPaths.get(key);
  if (!target) throw new Error('Unknown read path.');
  return target + (query ? '?' + query : '');
}

export async function read<T>(path: string, timeout = 9000): Promise<ApiResult<T>> {
  const readAt = Date.now();
  try {
    const response = await fetch(API_BASE + upstreamPath(path), {cache: 'no-store', signal: AbortSignal.timeout(timeout)});
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      return {ok: false, status: response.status, error: typeof body?.error === 'string' ? body.error : 'The read service returned an error.', readAt, detail: body};
    }
    return {ok: true, status: response.status, data: body as T, readAt};
  } catch {
    return {ok: false, status: 0, error: 'The LivingGraph read service is unreachable.', readAt};
  }
}

// Per-request de-duplication: a page and its metadata share one read.
export const getConfig = cache(() => read<Config>(endpoints.config()));
export const getGraph = cache(() => read<Graph>(endpoints.graph()));
export const getRun = cache((id: number) => read<ObjectRead<Run>>(endpoints.object('run', id)));
export const getModel = cache((id: string) => read<ObjectRead<Model>>(endpoints.object('model', id)));
export const getDataset = cache((id: string) => read<ObjectRead<Dataset>>(endpoints.object('dataset', id)));
export const getRevision = cache((id: string, version: number, height: number) => read<Revision>(endpoints.revision(id, version, height)));
export const getManifest = cache((id: string, version: number) => read<DatasetManifest>(endpoints.manifest(id, version)));
export const getReplay = (id: number) => read<Replay>(endpoints.replay(id), 12000);
export const getCollection = cache(<T,>(kind: 'dataset' | 'model' | 'run', offset = 0, ceiling = 0) =>
  read<Collection<T>>(endpoints.collection(kind, offset, ceiling)));
export const getComputeMethods = cache((offset = 0) => read<ComputeRead<ComputeMethod[]>>(endpoints.computeMethods(offset)));
export const getComputeMethod = cache((id: string) => read<ComputeRead<ComputeMethod>>(endpoints.computeMethod(id)));
export const getComputeRun = cache((id: number) => read<ComputeRead<ComputeRun>>(endpoints.computeRun(id)));
export const getComputeReplay = (id: number) => read<ComputeRead<ComputeReplay>>(endpoints.computeReplay(id), 12000);
export const getDrift = cache((id: number) => read<Drift>(endpoints.drift(id), 12000));
export const getComputeDrift = cache((method: string) => read<ComputeDrift>(endpoints.computeDrift(method), 12000));
export const getComputeOperators = cache((offset = 0) => read<ComputeOperators>(endpoints.computeOperators(offset)));
export const getDiscovery = (q: Parameters<typeof endpoints.discovery>[0]) => read<Discovery>(endpoints.discovery(q));
export const getIndexStatus = cache(() => read<IndexStatus>(endpoints.indexStatus()));
export const getReady = () => read<Ready>(endpoints.ready());
export const getTransaction = (hash: string) => read<Receipt>(endpoints.transaction(hash), 12000);

/** The configured chain, or null when the read service cannot be reached. */
export async function configuredChain(): Promise<string | null> {
  const config = await getConfig();
  return config.ok ? config.data.chain : null;
}
