// Featured stories per network. The home hero and "Try it" read these exact runs live.
// A missing run on the configured network shows an honest empty slot, never a hard-coded number.
export interface FeaturedCase {
  dataset: string;
  /** Revisions the story compares, oldest first. */
  revisions: [number, number];
  baseline: string;
  fork: string;
  /** Recorded runs keyed `${revision}:${method}`. A combination missing here is shown as a browser preview. */
  runs: Record<string, number>;
  /** The run on the front Result Record. */
  hero: number;
  /** A composed method that demonstrates the compute realm, when one exists. */
  composed?: {method: string; run: number};
}

export const cases: Record<string, FeaturedCase> = {
  // Seeded by scripts/dev-chain.mjs from official BLS data (scripts/story.mjs, examples/data/bls-ces-benchmark-2025.json).
  dev: {
    dataset: 'us-payrolls-2025', revisions: [1, 2], baseline: 'payrolls-mean', fork: 'payrolls-best-month',
    runs: {'1:payrolls-mean': 1, '2:payrolls-mean': 2, '2:payrolls-best-month': 3}, hero: 1,
    composed: {method: 'benchmark-revision', run: 3},
  },
  // The BLS story on the Onyx testnet, version 2 realms (evidence/deployment.json, onyxV2), signed by three accounts.
  'onyx-1': {
    dataset: 'us-payrolls-2025', revisions: [1, 2], baseline: 'payrolls-mean', fork: 'payrolls-best-month',
    runs: {'1:payrolls-mean': 1, '2:payrolls-mean': 2, '2:payrolls-best-month': 3}, hero: 1,
    composed: {method: 'benchmark-revision', run: 3},
  },
  'gnoland-1': {
    dataset: 'us-payrolls-2025', revisions: [1, 2], baseline: 'payrolls-mean', fork: 'payrolls-best-month',
    runs: {'1:payrolls-mean': 1, '2:payrolls-mean': 2, '2:payrolls-best-month': 3}, hero: 1,
    composed: {method: 'benchmark-revision', run: 3},
  },
};

export function caseFor(chain: string | null | undefined): FeaturedCase | null {
  return chain ? cases[chain] ?? null : null;
}
