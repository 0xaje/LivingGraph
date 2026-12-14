import type {Metadata} from 'next';
import {DocsLayout, DocSection} from '@/components/docs/DocsLayout';

export const metadata: Metadata = {title: 'Security', description: 'What LivingGraph protects, what it cannot, and how to report a problem.'};

const toc = [{id: 'wallet', label: 'Wallet and signing'}, {id: 'realms', label: 'Realms'}, {id: 'reads', label: 'Read service'}, {id: 'limits', label: 'What we cannot protect'}, {id: 'report', label: 'Report a problem'}];

export default function SecurityPage() {
  return (
    <DocsLayout current="/security" eyebrow="Security" title="Small surface," italic="stated limits." toc={toc}
      lead="This page describes the controls in the current code. It is not an audit.">
      <DocSection id="wallet" title="Wallet and signing">
        <p>This site never asks for a seed phrase, never sets gas and never sends GNOT. Reading needs no wallet and never opens Adena. Each contribution is one fixed realm call with zero transfer, shown in full before you approve it in Adena’s own window.</p>
        <p>Before asking Adena to sign, the site rechecks the account and network against what you reviewed, and sends you back to review if either changed. A request is sent once; if a receipt is missing, the site looks it up by hash instead of asking you to sign again.</p>
      </DocSection>
      <DocSection id="realms" title="Realms">
        <p>Dataset writes are authorised by the immediate caller and need the expected current version, so concurrent writers cannot overwrite each other. Methods and runs are append-only. Inputs, observation counts and magnitudes, page sizes and composed-program work are bounded. There is no arbitrary code execution.</p>
      </DocSection>
      <DocSection id="reads" title="Read service">
        <p>The read service checks the chain ID, caps concurrent reads and RPC deadlines, and bounds response sizes. A receipt is confirmed only when the raw transaction bytes hash to the requested ID. The server holds no signing key and cannot broadcast.</p>
      </DocSection>
      <DocSection id="limits" title="What we cannot protect">
        <p>Everything on chain is public, including contributor addresses. Never publish private or licensed data you may not share. A replay proves the arithmetic, not that the observations are true, and the evidence index is not a cryptographic inclusion proof.</p>
      </DocSection>
      <DocSection id="report" title="Report a problem">
        <p>Report vulnerabilities privately to the repository owner through the repository’s configured contact channel. Include the affected revision, impact and sanitised diagnostics. Never include wallet secrets or credentials.</p>
      </DocSection>
    </DocsLayout>
  );
}
