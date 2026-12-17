import type {Metadata} from 'next';
import deployment from '@/data/deployment.json';
import {DocsLayout, DocSection, DocTable} from '@/components/docs/DocsLayout';
import {ProofVerifier} from '@/components/docs/ProofVerifier';
import {CodeBlock} from '@/components/ui/CodeBlock';
import {getConfig, getIndexStatus} from '@/lib/gno/server';
import {transactionID} from '@/lib/tx-id.js';

const short = (a: string) => `${a.slice(0, 7)}…${a.slice(-4)}`;

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'Evidence', description: 'Deployment manifest, test proofs with dates and commands, and an in-browser proof verifier.'};

const toc = [{id: 'deployment', label: 'Deployment manifest'}, {id: 'transactions', label: 'Mainnet receipts'}, {id: 'verify', label: 'Verify a proof'}, {id: 'testnet', label: 'Onyx testnet history'}, {id: 'tests', label: 'Test proofs'}, {id: 'reproduce', label: 'Reproduce locally'}];

// evidence/deployment.json, copied into web/data at build time.
const {mainnet, onyx, onyxV2} = deployment;
const historicalTransactions = [
  ...onyx.deployments.map(d => ({label: `Upload ${d.path.split('/').pop()}`, signer: d.signer, confirmedHeight: d.confirmedHeight, hash: d.addpkgHash})),
  ...onyx.demo.transactions,
];

export default async function EvidencePage() {
  const [config, index] = await Promise.all([getConfig(), getIndexStatus()]);
  const readsMainnet = config.ok && config.data.chain === mainnet.chainId;
  const lastReceipt = mainnet.transactions.at(-1);
  return (
    <DocsLayout current="/evidence" eyebrow="Evidence" title="What was tested," italic="where, and how to repeat it." toc={toc}
      lead="Claims on this site point here. Everything below is either read live or checked into the repository with its date and command.">
      <DocSection id="deployment" title="Deployment manifest">
        <DocTable caption="Networks in evidence/deployment.json" head={['Network', 'Chain', 'RPC', 'Evidence', 'Observed']} rows={[
          ...(config.ok ? [[<strong key="n">This server</strong>, <code key="c">{config.data.chain}</code>, '—',
            <span key="r" className="flex flex-col font-mono text-[12.5px]"><span>{config.data.realms.dataset}</span><span>{config.data.realms.model}</span>{config.data.compute && <span>{config.data.compute.realm}</span>}</span>,
            index.ok ? `index ${index.data.state}${index.data.indexedThrough ? ` through ${index.data.indexedThrough}` : ''}` : 'read live']] : []),
          ['Gno mainnet', <code key="c">{mainnet.chainId}</code>, <code key="r" className="text-[12.5px] break-all">{mainnet.rpc}</code>,
            <a key="e" href="#transactions" className="underline underline-offset-2">{mainnet.transactions.length} verified receipts</a>,
            lastReceipt ? `Release through block ${lastReceipt.height.toLocaleString('en-US')}` : '—'],
          ['Onyx testnet history', <code key="c">{onyx.chainId}</code>, <code key="r" className="text-[12.5px] break-all">{onyx.rpc}</code>,
            <a key="e" href="#testnet" className="underline underline-offset-2">Historical releases</a>,
            `Initial source verification at block ${onyx.verification.observedHeight.toLocaleString('en-US')}`],
        ]} />
      </DocSection>
      <DocSection id="transactions" title="Verified mainnet receipts">
        <p>Each transaction below was checked against its Gno mainnet block and successful execution result. You can open the receipts without a wallet.</p>
        <DocTable caption={`Mainnet transactions, ${mainnet.transactions.length} verified`} head={['Step', 'Action', 'Role', 'Block', 'Transaction hash']}
          rows={mainnet.transactions.map(t => {
            const {hex} = transactionID(t.hash);
            const href = readsMainnet ? `/tx/${mainnet.chainId}/${hex}` : new URL(`/tx?hash=0x${hex}`, mainnet.rpc).href;
            return [t.step, t.label, <span key="role" className="capitalize">{t.role}</span>, t.height.toLocaleString('en-US'),
              <a key="hash" href={href} className="block break-all font-mono text-[12px] underline underline-offset-2">{hex}</a>];
          })} />
        <p className="text-[14.5px]"><a href="https://github.com/0xaje/LivingGraph/blob/main/evidence/deployment.json" className="underline underline-offset-2">View the deployment manifest on GitHub</a>.</p>
      </DocSection>
      <DocSection id="verify" title="Verify a proof">
        <p>Download a proof from any record page and check it here without a wallet. The verifier checks the transaction hash and input digests and recomputes supported arithmetic. Results using contributed operators such as <code>x:iqr</code> rely on Gno replay for the calculation.</p>
        <ProofVerifier />
      </DocSection>
      <DocSection id="testnet" title="Onyx testnet history">
        <p>These earlier releases ran on Onyx (<code>{onyx.chainId}</code>) before the move to mainnet.</p>
        <details className="rounded-[20px] border border-line p-4">
          <summary className="cursor-pointer font-semibold">2025 BLS walkthrough · {onyxV2.transactions.length} testnet transactions</summary>
          <div className="mt-4">
            <DocTable caption="Onyx BLS walkthrough transactions" head={['Step', 'Action', 'Block', 'Hash']}
              rows={onyxV2.transactions.map(t => [t.step, t.label, t.height.toLocaleString('en-US'),
                <code key="hash" className="break-all">{transactionID(t.hash).hex}</code>])} />
          </div>
        </details>
        <details className="rounded-[20px] border border-line p-4">
          <summary className="cursor-pointer font-semibold">Early explorer demo · {historicalTransactions.length} testnet transactions</summary>
          <div className="mt-4">
            <DocTable caption="Early Onyx demo transactions" head={['Action', 'Signer', 'Block', 'Hash']}
              rows={historicalTransactions.map(t => [t.label, <code key="signer">{short(t.signer)}</code>, t.confirmedHeight.toLocaleString('en-US'),
                <code key="hash" className="break-all">{t.hash}</code>])} />
          </div>
        </details>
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
