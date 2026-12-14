// Contribution actions and their exact realm calls. Ported from app/public/wallet.mjs and extended
// with documented revisions and the compute realm. Validation mirrors the realms; the realm stays authoritative.
import {programTokens} from '../compute.ts';

export const ADDRESS = /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/;
export const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const LABEL = /^[!-~]+$/;

export type RealmKey = 'dataset' | 'model' | 'compute';
export type ActionID = 'publish' | 'revise' | 'create' | 'compose' | 'fork' | 'record';

export interface Deployment { chain: string; realms: {dataset: string; model: string; compute?: string} }
export interface Account { address: string; chainId: string; rpcUrl?: string }

export interface PreparedCall {
  actionID: ActionID;
  label: string;
  chain: string;
  realmKey: RealmKey;
  realm: string;
  func: string;
  signature: string;
  args: string[];
  caller: string;
}

export const actionCards: {id: ActionID; title: string; body: string; who: string}[] = [
  {id: 'publish', title: 'Publish a dataset', body: 'Start a new series of up to 120 observations, with up to three decimal places, and its unit, source and license.', who: 'Anyone'},
  {id: 'revise', title: 'Revise a dataset', body: 'Append a corrected revision. Earlier ones stay readable.', who: 'Only the owner'},
  {id: 'create', title: 'Create a method', body: 'Define how a dataset is summarised: mean or peak.', who: 'Anyone'},
  {id: 'compose', title: 'Compose a method', body: 'Write a bounded program over a pinned revision, and build on published methods.', who: 'Anyone'},
  {id: 'fork', title: 'Fork a method', body: 'Make your own version of someone else’s method. It names its parent.', who: 'Anyone'},
  {id: 'record', title: 'Record a run', body: 'Run a method and keep the result on chain, pinned to the revision it read.', who: 'Anyone'},
];

export function slug(raw: unknown, label: string): string {
  const v = String(raw ?? '').trim();
  if (!SLUG.test(v)) throw new Error(`${label}: use 1–40 lowercase letters, digits or hyphens, not starting or ending with a hyphen.`);
  return v;
}

export function version(raw: unknown, label: string, min = 0): string {
  const v = String(raw ?? '').trim();
  if (!/^(?:0|[1-9][0-9]{0,14})$/.test(v) || Number(v) < min) throw new Error(`${label}: enter a whole number${min ? ` from ${min}` : ''}.`);
  return v;
}

export function parseSeries(raw: unknown): number[] {
  const text = String(raw ?? '').trim();
  if (!text) throw new Error('Enter at least one observation.');
  const items = text.split(/[\s,]+/).filter(Boolean);
  if (items.length > 120) throw new Error(`${items.length} values: a revision holds at most 120.`);
  return items.map(item => {
    if (!/^[-−+]?\d{1,7}(?:\.\d{1,3})?$/.test(item)) throw new Error(`“${item}” is not a number with at most three decimal places.`);
    const n = Number(item.replace('−', '-')) + 0;
    if (Math.abs(n) > 1e6) throw new Error(`${item} is outside ±1,000,000.`);
    return n;
  });
}

export interface Documentation { unit: string; source: string; license: string }
export function documentation(raw: Partial<Documentation>): Documentation | null {
  const unit = String(raw.unit ?? '').trim();
  const source = String(raw.source ?? '').trim();
  const license = String(raw.license ?? '').trim();
  if (!unit && !source && !license) return null;
  if (!LABEL.test(unit) || unit.length > 24) throw new Error('Unit: 1–24 visible characters without spaces, for example mm or 1 for dimensionless.');
  if (!LABEL.test(source) || source.length > 240 || !/^(?:https:\/\/|ipfs:\/\/|doi:)./.test(source)) {
    throw new Error('Source: an https://, ipfs:// or doi: reference without spaces, up to 240 characters.');
  }
  if (!LABEL.test(license) || license.length > 64) throw new Error('License: 1–64 visible characters without spaces, for example CC-BY-4.0.');
  return {unit, source, license};
}

export function program(raw: unknown): string {
  const text = String(raw ?? '').split(',').map(s => s.trim()).join(',');
  programTokens(text);
  return text;
}

/** Build the exact call Adena will sign. Throws a plain-language error for any invalid field. */
export function prepareCall(actionID: ActionID, values: Record<string, string>, deployment: Deployment, account: Account): PreparedCall {
  if (account.chainId !== deployment.chain || !ADDRESS.test(account.address)) {
    throw new Error('Connect an Adena account on the configured chain before reviewing.');
  }
  const base = {actionID, chain: deployment.chain, caller: account.address};
  const dataset = deployment.realms.dataset;
  const model = deployment.realms.model;
  const compute = deployment.realms.compute;
  switch (actionID) {
    case 'publish':
    case 'revise': {
      const id = slug(values.id, 'Dataset ID');
      const expected = actionID === 'publish' ? '0' : version(values.expected, 'Expected version', 1);
      const series = parseSeries(values.series).join(',');
      const doc = documentation(values);
      const label = actionID === 'publish' ? 'Publish a dataset' : 'Revise a dataset';
      if (doc) {
        return {...base, label, realmKey: 'dataset', realm: dataset, func: 'PublishDocumented',
          signature: 'PublishDocumented(id, expected, values, unit, source, license)', args: [id, expected, series, doc.unit, doc.source, doc.license]};
      }
      return {...base, label, realmKey: 'dataset', realm: dataset, func: 'Publish', signature: 'Publish(id, expected, values)', args: [id, expected, series]};
    }
    case 'create': {
      const algorithm = values.algorithm === 'peak' ? 'peak' : values.algorithm === 'mean' ? 'mean' : null;
      if (!algorithm) throw new Error('Choose mean or peak.');
      return {...base, label: 'Create a method', realmKey: 'model', realm: model, func: 'Create', signature: 'Create(id, dataset, algorithm)',
        args: [slug(values.id, 'Method ID'), slug(values.dataset, 'Dataset ID'), algorithm]};
    }
    case 'compose': {
      if (!compute) throw new Error('The compute realm is not configured on this deployment.');
      return {...base, label: 'Compose a method', realmKey: 'compute', realm: compute, func: 'Publish', signature: 'Publish(id, source, version, program)',
        args: [slug(values.id, 'Method ID'), slug(values.dataset, 'Dataset ID'), version(values.version, 'Revision', 1), program(values.program)]};
    }
    case 'fork': {
      const id = slug(values.id, 'New method ID');
      const parent = slug(values.parent, 'Parent method');
      if (values.parentKind === 'compute') {
        if (!compute) throw new Error('The compute realm is not configured on this deployment.');
        return {...base, label: 'Fork a method', realmKey: 'compute', realm: compute, func: 'Fork', signature: 'Fork(id, parent, program)',
          args: [id, parent, program(values.program)]};
      }
      const algorithm = values.algorithm === 'peak' ? 'peak' : values.algorithm === 'mean' ? 'mean' : null;
      if (!algorithm) throw new Error('Choose mean or peak for the fork.');
      return {...base, label: 'Fork a method', realmKey: 'model', realm: model, func: 'Fork', signature: 'Fork(id, parent, algorithm)', args: [id, parent, algorithm]};
    }
    case 'record': {
      const id = slug(values.id, 'Method ID');
      if (values.methodKind === 'compute') {
        if (!compute) throw new Error('The compute realm is not configured on this deployment.');
        return {...base, label: 'Record a run', realmKey: 'compute', realm: compute, func: 'Record', signature: 'Record(id)', args: [id]};
      }
      return {...base, label: 'Record a run', realmKey: 'model', realm: model, func: 'Record', signature: 'Record(id, version)',
        args: [id, version(values.version, 'Revision')]};
    }
  }
}

const allowed: Record<RealmKey, string[]> = {dataset: ['Publish', 'PublishDocumented'], model: ['Create', 'Fork', 'Record'], compute: ['Publish', 'Fork', 'Record']};

/** Re-check a prepared call against the live deployment right before signing. */
export function assertSignable(call: PreparedCall, deployment: Deployment): void {
  if (call.chain !== deployment.chain || call.realm !== deployment.realms[call.realmKey] || !allowed[call.realmKey].includes(call.func)) {
    throw new Error('The deployment changed. Review the transaction again.');
  }
}
