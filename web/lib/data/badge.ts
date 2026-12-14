import 'server-only';
import {getComputeMethod, getComputeReplay, getComputeRun, getConfig, getReplay, getRun} from '@/lib/gno/server';

export interface BadgeData { ok: boolean; verified: boolean; method: string; version: number | null; milli: number | null; chain: string; reason?: string }

/** Badge state comes from a live realm replay. Anything else reads "Not verified". */
export async function loadBadge(kind: 'run' | 'compute-run', chain: string, id: number): Promise<BadgeData> {
  const config = await getConfig();
  if (!config.ok || config.data.chain !== chain) return {ok: false, verified: false, method: '—', version: null, milli: null, chain, reason: 'wrong chain'};
  if (kind === 'run') {
    const [run, replay] = await Promise.all([getRun(id), getReplay(id)]);
    if (!run.ok) return {ok: false, verified: false, method: '—', version: null, milli: null, chain, reason: 'not found'};
    const r = run.data.item;
    return {ok: true, verified: replay.ok && replay.data.matches && replay.data.milli === r.milli, method: r.model, version: r.version, milli: r.milli, chain};
  }
  const [run, replay] = await Promise.all([getComputeRun(id), getComputeReplay(id)]);
  if (!run.ok) return {ok: false, verified: false, method: '—', version: null, milli: null, chain, reason: 'not found'};
  const m = await getComputeMethod(run.data.item.method);
  return {ok: true, verified: replay.ok && replay.data.item.matches && replay.data.item.milli === run.data.item.milli, method: run.data.item.method,
    version: m.ok ? m.data.item.version : null, milli: run.data.item.milli, chain};
}
