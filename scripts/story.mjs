// The reference demonstration, built from official U.S. Bureau of Labor Statistics data
// (examples/data/bls-ces-benchmark-2025.json). Every observation comes from that extract; nothing is invented.
//
// Roles are separate accounts: a data steward republishes the official tables, a method author records results and
// keeps a living report, and a challenger forks a method and contributes an operator written in Gno.
// The order matters: the report cites a figure before the revision is published, so it can notice the correction.
import {readFile} from 'node:fs/promises';

export const extract = JSON.parse(await readFile(new URL('../examples/data/bls-ces-benchmark-2025.json', import.meta.url), 'utf8'));
const [payrolls, earnings] = extract.datasets;
const values = (dataset, version) => dataset.revisions.find(r => r.version === version).values.join(',');
const documented = (dataset, version) =>
  ['PublishDocumented', [dataset.id, version - 1, values(dataset, version), dataset.unit, extract.source, extract.license]];

/** Roles, in signing order. A role is a key name on the development chain and a named account elsewhere. */
export const roles = ['steward', 'author', 'challenger'];

/**
 * Steps of the story. A step is a call {label, realm: 'dataset' | 'model' | 'compute' | 'report', func, args, signer}
 * or a contributor deployment {label, deploy: 'iqr' | 'report', signer}.
 */
export const steps = [
  {label: 'The steward publishes 2025 payroll changes as first published', realm: 'dataset', ...call(documented(payrolls, 1)), signer: 'steward'},
  {label: 'The steward publishes March 2025 hourly earnings as estimated', realm: 'dataset', ...call(documented(earnings, 1)), signer: 'steward'},
  {label: 'The author creates the average monthly gain', realm: 'model', func: 'Create', args: ['payrolls-mean', payrolls.id, 'mean'], signer: 'author'},
  {label: 'The author records the average on the first print', realm: 'model', func: 'Record', args: ['payrolls-mean', 0], signer: 'author'},
  {label: 'The author publishes jobs added in 2025, pinned to the first print', realm: 'compute', func: 'Publish', args: ['jobs-added-2025', payrolls.id, 1, 'sum'], signer: 'author'},
  {label: 'The author deploys a living report realm', deploy: 'report', signer: 'author'},
  {label: 'The report cites jobs added in 2025', realm: 'report', func: 'Cite', args: ['jobs-added-2025', 'Jobs added in 2025, as first published'], signer: 'author'},
  {label: 'The challenger deploys an interquartile range operator written in Gno', deploy: 'iqr', signer: 'challenger'},
  {label: 'The author publishes the median hourly wage across industries', realm: 'compute', func: 'Publish', args: ['earnings-median', earnings.id, 1, 'median'], signer: 'author'},
  {label: 'The author records the median wage', realm: 'compute', func: 'Record', args: ['earnings-median'], signer: 'author'},
  {label: 'The steward publishes the benchmark revision of payrolls', realm: 'dataset', ...call(documented(payrolls, 2)), signer: 'steward'},
  {label: 'The steward publishes the revised hourly earnings', realm: 'dataset', ...call(documented(earnings, 2)), signer: 'steward'},
  {label: 'The author records the average on the revision', realm: 'model', func: 'Record', args: ['payrolls-mean', 0], signer: 'author'},
  {label: 'The challenger forks the best month', realm: 'model', func: 'Fork', args: ['payrolls-best-month', 'payrolls-mean', 'peak'], signer: 'challenger'},
  {label: 'The challenger records the best month on the revision', realm: 'model', func: 'Record', args: ['payrolls-best-month', 2], signer: 'challenger'},
  {label: 'The author composes what the benchmark removed', realm: 'compute', func: 'Publish', args: ['benchmark-revision', payrolls.id, 2, 'sum,@jobs-added-2025,-'], signer: 'author'},
  {label: 'The author records what the benchmark removed', realm: 'compute', func: 'Record', args: ['benchmark-revision'], signer: 'author'},
  {label: 'The challenger publishes the wage spread with the Gno operator', realm: 'compute', func: 'Publish', args: ['earnings-spread', earnings.id, 2, 'x:iqr'], signer: 'challenger'},
  {label: 'The challenger records the wage spread', realm: 'compute', func: 'Record', args: ['earnings-spread'], signer: 'challenger'},
  {label: 'The challenger publishes the hiring trend on the revision', realm: 'compute', func: 'Publish', args: ['payrolls-trend', payrolls.id, 2, 'trend'], signer: 'challenger'},
  {label: 'The challenger records the hiring trend', realm: 'compute', func: 'Record', args: ['payrolls-trend'], signer: 'challenger'},
];

function call([func, args]) {
  return {func, args};
}

/** Results the story must produce, checked after seeding. Values are milli-units. */
export const expected = {
  modelRuns: [{id: 1, model: 'payrolls-mean', version: 1, milli: 48666}, {id: 2, model: 'payrolls-mean', version: 2, milli: 15083},
    {id: 3, model: 'payrolls-best-month', version: 2, milli: 108000}],
  computeRuns: [{id: 1, method: 'jobs-added-2025', milli: 584000, byRealm: 'report'}, {id: 2, method: 'earnings-median', milli: 37155},
    {id: 3, method: 'benchmark-revision', milli: -403000}, {id: 4, method: 'earnings-spread', milli: 11170}, {id: 5, method: 'payrolls-trend', milli: -2541}],
  drift: {method: 'jobs-added-2025', milli: 584000, current: 181000},
};
