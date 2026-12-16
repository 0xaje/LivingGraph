import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';

const [, , source] = process.argv;
if (!source) throw new Error('Usage: node scripts/release-evidence.mjs <signed-local-proof.json>');
const proof = JSON.parse(await readFile(source, 'utf8'));
if (!proof.deploymentCheck?.verified || !proof.hosting?.restored || proof.tracking?.confirmed?.status !== 'confirmed') {
  throw new Error('The three-realm hosted rehearsal did not complete.');
}
const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim();
console.log(JSON.stringify({schema: 'livinggraph/release-evidence/1',
  source: {commit: git('rev-parse', 'HEAD'), dirty: Boolean(git('-c', 'core.excludesFile=', 'status', '--porcelain', '--untracked-files=no'))},
  context: 'Disposable local Gno chain with temporary signers. This record is not a public-network deployment.',
  toolchain: {node: process.version, platform: process.platform, gno: process.env.LIVINGGRAPH_GNO_RELEASE ?? null,
    browser: proof.browser?.version ?? null},
  network: proof.chain, deployment: proof.deploymentCheck, hosting: proof.hosting,
  outputMilli: proof.graph.runs.map(run => run.milli), historicalReplay: proof.replay, composedMilli: proof.indexProof.computeMilli,
  receiptChecks: {confirmed: proof.tracking.confirmed.status, failed: proof.tracking.failure.status},
  index: {stablePage: proof.stablePage, evidenceDuringOutage: proof.indexProof.servedDuringOutage},
  successfulTransactions: proof.transactions.length, browserChecks: proof.browser?.checks ?? [], rejected: proof.rejected,
}, null, 2));
