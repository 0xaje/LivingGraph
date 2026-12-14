import {formatDelta, formatMilli} from './format.ts';

// What differs between two recorded runs, and how much of the difference that explains.
export interface ComparableRun {
  kind: 'run' | 'compute-run';
  id: number;
  dataset: string;
  method: string;
  version: number;
  milli: number;
}

export type Cause = 'identical' | 'method' | 'revision' | 'both' | 'dataset';

export interface Verdict {
  cause: Cause;
  delta: number;
  /** One sentence, e.g. "Same revision (v2), different method: +12.000 from the method alone." */
  line: string;
}

export function verdict(a: ComparableRun, b: ComparableRun): Verdict {
  const delta = b.milli - a.milli;
  const d = formatDelta(delta);
  if (a.dataset !== b.dataset) {
    return {cause: 'dataset', delta, line: `Different datasets (${a.dataset} and ${b.dataset}): the numbers measure different things, so the difference of ${d} is not a comparison.`};
  }
  const sameMethod = a.method === b.method;
  const sameVersion = a.version === b.version;
  if (sameMethod && sameVersion) {
    return {cause: 'identical', delta, line: delta === 0
      ? `Same method and same revision (v${a.version}): both runs recorded ${formatMilli(a.milli)}, as a deterministic method must.`
      : `Same method and same revision (v${a.version}), yet the values differ by ${d}. Replay both in Gno before relying on either.`};
  }
  if (sameVersion) return {cause: 'method', delta, line: `Same revision (v${a.version}), different method: ${d} from the method alone.`};
  if (sameMethod) return {cause: 'revision', delta, line: `Same method, different revision (v${a.version} → v${b.version}): ${d} from the data alone.`};
  return {cause: 'both', delta, line: `Both the method and the revision differ (v${a.version} → v${b.version}), so ${d} mixes two causes. Compare one variable at a time.`};
}

/** For a "both" verdict: runs that change one variable at a time, when they exist. */
export function oneVariablePairs<T extends ComparableRun>(a: T, b: T, runs: T[]): {method: T | null; revision: T | null} {
  return {
    // Same revision as a, the method of b: isolates the method.
    method: runs.find(r => r.kind === b.kind && r.method === b.method && r.version === a.version && r.dataset === a.dataset) ?? null,
    // Same method as a, the revision of b: isolates the revision.
    revision: runs.find(r => r.kind === a.kind && r.method === a.method && r.version === b.version && r.dataset === a.dataset) ?? null,
  };
}
