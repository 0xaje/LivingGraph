// Serializable atlas model shared by the server loader and the client atlas.
export type NodeKind = 'dataset' | 'method' | 'run';

export interface AtlasNode {
  key: string;
  kind: NodeKind;
  /** run | compute-run for runs, model | compute-method for methods. */
  family: 'dataset' | 'model' | 'compute-method' | 'run' | 'compute-run';
  id: string;
  label: string;
  sub: string;
  owner: string;
  dataset: string;
  /** Datasets: latest revision. Runs: pinned revision. Methods: pinned revision for compute methods. */
  version: number | null;
  milli: number | null;
  method: string | null;
  parent: string | null;
  isFork: boolean;
  block: number | null;
  hash: string | null;
  href: string;
  /** Keys of upstream nodes (dataset → method → run). */
  from: string[];
  replay: 'match' | 'mismatch' | 'unchecked' | null;
}

export interface AtlasData {
  chain: string;
  height: number;
  nodes: AtlasNode[];
  revisions: Record<string, number[][]>;
  truncated: boolean;
  indexed: boolean;
  totals: {datasets: number; models: number; runs: number};
}

export function nodeKey(family: AtlasNode['family'], id: string | number): string {
  const prefix = {dataset: 'dataset', model: 'method', 'compute-method': 'cmethod', run: 'run', 'compute-run': 'crun'}[family];
  return `${prefix}-${id}`;
}

/** Every node upstream and downstream of a key: the path a selection highlights. */
export function lineage(nodes: AtlasNode[], key: string): Set<string> {
  const byKey = new Map(nodes.map(n => [n.key, n]));
  const down = new Map<string, string[]>();
  for (const n of nodes) for (const f of n.from) down.set(f, [...(down.get(f) ?? []), n.key]);
  const seen = new Set<string>([key]);
  const up = [key];
  while (up.length) for (const f of byKey.get(up.pop()!)?.from ?? []) if (!seen.has(f)) { seen.add(f); up.push(f); }
  const dn = [key];
  while (dn.length) for (const c of down.get(dn.pop()!) ?? []) if (!seen.has(c)) { seen.add(c); dn.push(c); }
  return seen;
}
