import 'server-only';
import {getComputeDrift, getComputeMethod, getComputeReplay, getComputeRun, getConfig, getDrift, getReplay, getRun} from '@/lib/gno/server';

/** drift: the data was revised after the record, and the same method gives `current` on revision `latest` (read live, not recorded). */
export interface BadgeData { ok: boolean; verified: boolean; method: string; version: number | null; milli: number | null; chain: string; reason?: string;
  drift?: {latest: number; current: number} }

/** Badge state comes from a live realm replay. Anything else reads "Not verified". */
export async function loadBadge(kind: 'run' | 'compute-run', chain: string, id: number): Promise<BadgeData> {
  const config = await getConfig();
  if (!config.ok || config.data.chain !== chain) return {ok: false, verified: false, method: '—', version: null, milli: null, chain, reason: 'wrong chain'};
  if (kind === 'run') {
    const [run, replay, drift] = await Promise.all([getRun(id), getReplay(id), getDrift(id)]);
    if (!run.ok) return {ok: false, verified: false, method: '—', version: null, milli: null, chain, reason: 'not found'};
    const r = run.data.item;
    return {ok: true, verified: replay.ok && replay.data.matches && replay.data.milli === r.milli, method: r.model, version: r.version, milli: r.milli, chain,
      drift: drift.ok && drift.data.latest > r.version && drift.data.current !== r.milli ? {latest: drift.data.latest, current: drift.data.current} : undefined};
  }
  const [run, replay] = await Promise.all([getComputeRun(id), getComputeReplay(id)]);
  if (!run.ok) return {ok: false, verified: false, method: '—', version: null, milli: null, chain, reason: 'not found'};
  const [m, drift] = await Promise.all([getComputeMethod(run.data.item.method), getComputeDrift(run.data.item.method)]);
  const d = drift.ok ? drift.data : null;
  return {ok: true, verified: replay.ok && replay.data.item.matches && replay.data.item.milli === run.data.item.milli, method: run.data.item.method,
    version: m.ok ? m.data.item.version : null, milli: run.data.item.milli, chain,
    drift: d && d.latest > d.version && d.current !== run.data.item.milli ? {latest: d.latest, current: d.current} : undefined};
}
