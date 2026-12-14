import type {Metadata} from 'next';
import {DocsLayout, DocSection, DocTable} from '@/components/docs/DocsLayout';
import {Banner} from '@/components/ui/States';

export const metadata: Metadata = {title: 'Privacy', robots: {index: false}};

const stored = [
  ['livinggraph:receipts', 'Transaction hashes you sent or looked up, so you can re-check them'],
  ['livinggraph:drafts', 'Unsigned contribution drafts'],
  ['livinggraph:wallet-connected', 'Whether to reconnect Adena when you return'],
  ['livinggraph:mainnet-confirmed', 'That you acknowledged mainnet costs once'],
  ['livinggraph:primer-dismissed', 'That you closed the first-time explainer'],
  ['livinggraph:last-visit', 'The record you last opened, for the continue banner'],
  ['theme', 'Dark or light theme'],
];

export default function PrivacyPage() {
  return (
    <DocsLayout current="/legal/privacy" eyebrow="Legal" title="Privacy" toc={[]}>
      <Banner tone="info">Draft for the owner’s review. Not yet adopted, and not legal advice.</Banner>
      <DocSection id="collect" title="What this site collects">
        <p>No account, no analytics, no tracking cookies and no third-party scripts. Fonts are served from this site. Hosting providers may keep ordinary request logs.</p>
      </DocSection>
      <DocSection id="browser" title="Stored only in your browser">
        <DocTable caption="Local storage keys" head={['Key', 'Purpose']} rows={stored.map(([k, v]) => [<code key="k">{k}</code>, v])} />
        <p>Clear them at any time from your browser’s site data settings.</p>
      </DocSection>
      <DocSection id="chain" title="On chain">
        <p>Your address and everything you contribute become public, permanent records on the network you sign for. This site cannot remove them.</p>
      </DocSection>
    </DocsLayout>
  );
}
