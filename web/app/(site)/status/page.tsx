import type {Metadata} from 'next';
import {DocsLayout} from '@/components/docs/DocsLayout';
import {StatusBoard} from '@/components/docs/StatusBoard';
import {configuredChain} from '@/lib/gno/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'Network status', description: 'The network this site reads, its latest block, realm health and read latency.'};

export default async function StatusPage() {
  const chain = await configuredChain();
  return (
    <DocsLayout current="/status" eyebrow="Status" title="Is the chain" italic="answering right now?" toc={[]}
      lead="Read live from your browser through this site. The network pill in the header shows a live dot only after a successful read in the last 60 seconds.">
      <StatusBoard chain={chain} />
    </DocsLayout>
  );
}
