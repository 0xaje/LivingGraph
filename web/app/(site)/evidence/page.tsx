import type {Metadata} from 'next';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {DocsLayout, DocSection, DocTable} from '@/components/docs/DocsLayout';
import {ProofVerifier} from '@/components/docs/ProofVerifier';
import {CodeBlock} from '@/components/ui/CodeBlock';
import {getConfig, getIndexStatus} from '@/lib/gno/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'Evidence', description: 'Deployment manifest, test proofs with dates and commands, and an in-browser proof verifier.'};

const toc = [{id: 'deployment', label: 'Deployment manifest'}, {id: 'verify', label: 'Verify a proof'}, {id: 'tests', label: 'Test proofs'}, {id: 'reproduce', label: 'Reproduce locally'}];

async function manifest() {
  try { return JSON.parse(await readFile(path.join(process.cwd(), '..', 'evidence', 'deployment.json'), 'utf8')); } catch { return null; }
}

export default async function EvidencePage() {
  const [m, config, index] = await Promise.all([manifest(), getConfig(), getIndexStatus()]);
  const networks = m ? (['onyx', 'mainnet'] as const).filter(k => m[k]).map(k => ({key: k, ...m[k]})) : [];
  return (
    <DocsLayout current="/evidence" eyebrow="Evidence" title="What was tested," italic="where, and how to repeat it." toc={toc}
      lead="Claims on this site point here. Everything below is either read live or checked into the repository with its date and command.">
      <DocSection id="deployment" title="Deployment manifest">
        <DocTable caption="Networks in evidence/deployment.json" head={['Network', 'Chain', 'RPC', 'LivingGraph realms', 'Observed']} rows={[
          ...(config.ok ? [[<strong key="n">This server</strong>, <code key="c">{config.data.chain}</code>, '—',
            <span key="r" className="flex flex-col font-mono text-[12.5px]"><span>{config.data.realms.dataset}</span><span>{config.data.realms.model}</span>{config.data.compute && <span>{config.data.compute.realm}</span>}</span>,
            index.ok ? `index ${index.data.state}${index.data.indexedThrough ? ` through ${index.data.indexedThrough}` : ''}` : 'read live']] : []),
          ...networks.map(n => [n.key === 'mainnet' ? 'Mainnet' : 'Onyx testnet', <code key="c">{n.chainId}</code>, <code key="r" className="text-[12.5px] break-all">{n.rpc}</code>,
            n.deployments?.length ? `${n.deployments.length} deployed` : <span key="d" className="text-warning">Not deployed yet</span>,
            n.observedHeight ? `height ${n.observedHeight.toLocaleString('en-US')} on ${n.observedOn}` : '—']),
        ]} />
        <p className="text-[14.5px]">No public LivingGraph deployment is recorded yet. Mainnet uploads, activation and a funded wallet demo are release gates that need the owner’s approval.</p>
      </DocSection>
      <DocSection id="verify" title="Verify a proof">
        <p>Download a proof from any record page, then check it here. The verifier recomputes the transaction hash, the input digests and the arithmetic. It does not prove consensus inclusion or that the data is true.</p>
        <ProofVerifier />
      </DocSection>
      <DocSection id="tests" title="Test proofs">
        <DocTable caption="Test suites and their commands" head={['Suite', 'Command', 'Covers']} rows={[
          ['Realms', <code key="c">gno test -v ./chain/dataset ./chain/model ./chain/compute</code>, 'Revisions, ownership, replay, composed programs and units'],
          ['SDK and read service', <code key="c">npm test</code>, 'Receipts, paging, index, proofs, transport limits'],
          ['Frontend logic', <code key="c">npm --prefix web test</code>, 'Arithmetic port, actions, previews, verdicts, browser proof verifier'],
          ['Signed local chain', <code key="c">node scripts/local-proof.mjs</code>, 'Real uploads and transactions on a disposable chain'],
          ['Proof file', <code key="c">node scripts/verify-run-proof.mjs proof.json</code>, 'Offline check of one downloaded proof'],
        ]} />
        <p className="text-[14.5px]">Dated results for each rehearsal are in <code>evidence/README.md</code>, with signed local receipts in <code>evidence/local-proof.json</code> and <code>evidence/wallet-proof.json</code>.</p>
      </DocSection>
      <DocSection id="reproduce" title="Reproduce locally">
        <p>Start a persistent development chain with the same story this site shows, then run the frontend against it.</p>
        <CodeBlock lang="bash" code={`GNO_BIN=/path/to/gno-tools node scripts/dev-chain.mjs\n# in another terminal\ncd web && npm install && npm run dev`} />
      </DocSection>
    </DocsLayout>
  );
}
