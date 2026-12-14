// Browser-local memory: drafts, tracked receipts and last visit. Never on chain, never sent anywhere.
export interface TrackedReceipt { hash: string; chain: string; label: string; status: 'submitted' | 'confirmed' | 'failed' | 'not-found' | 'unavailable'; height?: number; at: number }
export interface Draft { action: string; title: string; values: Record<string, string>; at: number }

const RECEIPTS = 'livinggraph:receipts';
const DRAFTS = 'livinggraph:drafts';
const VISIT = 'livinggraph:last-visit';

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try { return JSON.parse(localStorage.getItem(key) ?? '') ?? fallback; } catch { return fallback; }
}
function writeJSON(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export function loadReceipts(): TrackedReceipt[] { return readJSON<TrackedReceipt[]>(RECEIPTS, []).slice(0, 50); }
export function trackReceipt(r: TrackedReceipt) {
  const list = loadReceipts().filter(x => !(x.hash === r.hash && x.chain === r.chain));
  writeJSON(RECEIPTS, [r, ...list].slice(0, 50));
}
export function updateReceipt(hash: string, chain: string, patch: Partial<TrackedReceipt>) {
  writeJSON(RECEIPTS, loadReceipts().map(r => r.hash === hash && r.chain === chain ? {...r, ...patch} : r));
}
export function forgetReceipt(hash: string, chain: string) {
  writeJSON(RECEIPTS, loadReceipts().filter(r => !(r.hash === hash && r.chain === chain)));
}

export function loadDrafts(): Draft[] { return readJSON<Draft[]>(DRAFTS, []); }
export function saveDraft(d: Draft) { writeJSON(DRAFTS, [d, ...loadDrafts().filter(x => x.action !== d.action)].slice(0, 6)); }
export function clearDraft(action: string) { writeJSON(DRAFTS, loadDrafts().filter(x => x.action !== action)); }

/** Highest run ID seen on the previous visit, per chain; returns the old value and stores the new one. */
export function markVisit(chain: string, latestRun: number): number | null {
  const all = readJSON<Record<string, number>>(VISIT, {});
  const previous = all[chain] ?? null;
  writeJSON(VISIT, {...all, [chain]: Math.max(latestRun, previous ?? 0)});
  return previous;
}
