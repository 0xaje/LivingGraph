import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {Badge} from '@/components/record/Badge';
import {loadBadge} from '@/lib/data/badge';
import {publicURL} from '@/lib/site';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {robots: {index: false}};

export default async function EmbedComposedRun({params, searchParams}: {params: Promise<{chain: string; runId: string}>; searchParams: Promise<{theme?: string; variant?: string}>}) {
  const {chain, runId} = await params;
  const {theme, variant} = await searchParams;
  if (!/^[1-9]\d{0,15}$/.test(runId)) notFound();
  const data = await loadBadge('compute-run', chain, Number(runId));
  return (
    <div style={{padding: 12}}>
      <Badge data={data} href={`${publicURL()}/cr/${chain}/${runId}`} theme={theme === 'light' ? 'light' : 'dark'} compact={variant === 'compact'} />
    </div>
  );
}
