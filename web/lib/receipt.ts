import type {Receipt, ReceiptEvent} from './gno/types.ts';

// Plain reasons come from the read service; these add what to do next.
const fixes: [string, string][] = [
  ['expected current version', 'Someone may have published a newer revision first, or this account is not the owner. Reload and review again.'],
  ['unused model ID', 'That ID is taken. Choose another and review again.'],
  ['unused method ID', 'That ID may be taken, or the revision may not exist. Check both and review again.'],
  ['does not exist', 'Check the ID in the atlas, then review again.'],
  ['observations', 'Fix the observations and review again.'],
  ['units do not combine', 'Change the program so the units line up, then review again.'],
  ['not well formed', 'Edit the program and review again; the browser preview shows the same error before you sign.'],
  ['divides by zero', 'Guard the divisor or pin a revision where it is not zero.'],
  ['budget', 'Use fewer or shallower dependencies.'],
];

export function suggestedFix(reason: string | null | undefined): string | null {
  if (!reason) return null;
  return fixes.find(([k]) => reason.includes(k))?.[1] ?? 'Check the inputs against the realm rules in the methodology, then review again.';
}

/** Where each receipt event's new object lives. */
export function eventLink(chain: string, e: ReceiptEvent): {href: string; label: string} | null {
  switch (e.type) {
    case 'DatasetPublished': return {href: `/d/${chain}/${e.dataset}/v/${e.version}`, label: `${e.dataset} v${e.version}`};
    case 'ModelPublished': return {href: `/m/${chain}/${e.model}`, label: `method ${e.model}`};
    case 'ExecutionRecorded': return {href: `/r/${chain}/${e.run}`, label: `run ${e.run}`};
    case 'ComputeMethodPublished': return {href: `/c/${chain}/${e.method}`, label: `composed method ${e.method}`};
    case 'ComputeExecutionRecorded': return {href: `/cr/${chain}/${e.run}`, label: `composed run ${e.run}`};
  }
  return null;
}

/** The next most useful thing after a confirmed transaction. */
export function nextActions(chain: string, receipt: Receipt): {href: string; label: string}[] {
  const out: {href: string; label: string}[] = [];
  for (const e of receipt.events ?? []) {
    if (e.type === 'DatasetPublished') {
      out.push({href: `/contribute?action=record&dataset=${e.dataset}&version=${e.version}`, label: `Record a run on v${e.version}`});
      out.push({href: `/contribute?action=create&dataset=${e.dataset}`, label: 'Create a method on it'});
    } else if (e.type === 'ModelPublished') {
      out.push({href: `/contribute?action=record&method=${e.model}`, label: `Record a run of ${e.model}`});
    } else if (e.type === 'ComputeMethodPublished') {
      out.push({href: `/contribute?action=record&method=${e.method}&kind=compute`, label: `Record a run of ${e.method}`});
    } else if (e.type === 'ExecutionRecorded') {
      out.push({href: `/r/${chain}/${e.run}`, label: `Open record № ${String(e.run).padStart(4, '0')}`});
      out.push({href: `/atlas?focus=run-${e.run}`, label: 'See it in the atlas'});
    } else if (e.type === 'ComputeExecutionRecorded') {
      out.push({href: `/cr/${chain}/${e.run}`, label: `Open composed record ${e.run}`});
    }
  }
  return out.slice(0, 3);
}

export const HASH = /^(?:[0-9A-Fa-f]{64}|[A-Za-z0-9+/_-]{43}=?)$/;
