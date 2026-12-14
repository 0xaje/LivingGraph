// One typed list of read-service paths, shared by the server reader and the browser hooks.
export const endpoints = {
  config: () => '/api/config',
  graph: () => '/api/graph',
  object: (kind: 'dataset' | 'model' | 'run', id: string | number) => `/api/object?kind=${kind}&id=${encodeURIComponent(String(id))}`,
  replay: (id: number) => `/api/replay?id=${id}`,
  drift: (id: number) => `/api/drift?id=${id}`,
  revision: (id: string, version: number, height: number) => `/api/revision?id=${encodeURIComponent(id)}&version=${version}&height=${height}`,
  collection: (kind: 'dataset' | 'model' | 'run', offset = 0, ceiling = 0) => `/api/collection?kind=${kind}&offset=${offset}&ceiling=${ceiling}`,
  manifest: (id: string, version: number) => `/api/dataset-manifest?id=${encodeURIComponent(id)}&version=${version}`,
  computeMethods: (offset = 0) => `/api/compute?kind=methods&offset=${offset}`,
  computeMethod: (id: string) => `/api/compute?kind=method&id=${encodeURIComponent(id)}`,
  computeRun: (id: number) => `/api/compute?kind=run&id=${id}`,
  computeReplay: (id: number) => `/api/compute?kind=replay&id=${id}`,
  computeDrift: (id: string) => `/api/compute?kind=drift&id=${encodeURIComponent(id)}`,
  computeOperators: (offset = 0) => `/api/compute?kind=operators&offset=${offset}`,
  discovery: (q: {kind?: string; q?: string; owner?: string; before?: number | null; limit?: number} = {}) => {
    const p = new URLSearchParams();
    if (q.kind) p.set('kind', q.kind);
    if (q.q) p.set('q', q.q);
    if (q.owner) p.set('owner', q.owner);
    if (q.before) p.set('before', String(q.before));
    p.set('limit', String(q.limit ?? 20));
    return `/api/discovery?${p}`;
  },
  runProof: (id: number, kind: 'run' | 'compute-run' = 'run') => `/api/run-proof?id=${id}&kind=${kind}`,
  transaction: (hash: string) => `/api/transaction?hash=${encodeURIComponent(hash)}`,
  signing: () => '/api/signing',
  indexStatus: () => '/api/index/status',
  ready: () => '/api/readyz',
  health: () => '/api/healthz',
} as const;

/** Read-service paths the same-origin proxy may forward. Anything else is refused. */
export const proxiedPaths = new Map<string, string>([
  ['config', '/api/config'], ['graph', '/api/graph'], ['object', '/api/object'], ['replay', '/api/replay'], ['drift', '/api/drift'],
  ['revision', '/api/revision'], ['collection', '/api/collection'], ['dataset-manifest', '/api/dataset-manifest'],
  ['compute', '/api/compute'], ['discovery', '/api/discovery'], ['run-proof', '/api/run-proof'],
  ['transaction', '/api/transaction'], ['signing', '/api/signing'], ['index/status', '/api/index/status'],
  ['readyz', '/readyz'], ['healthz', '/healthz'],
]);
