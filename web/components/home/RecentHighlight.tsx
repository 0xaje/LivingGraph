'use client';
import {useEffect, useState} from 'react';
import {markVisit} from '@/lib/local';

/** Returning visitors see how many runs were added since their last visit (stored locally only). */
export function RecentHighlight({chain, latestRunId}: {chain: string; latestRunId: number}) {
  const [added, setAdded] = useState(0);
  useEffect(() => {
    const previous = markVisit(chain, latestRunId);
    if (previous != null && latestRunId > previous) setAdded(latestRunId - previous);
  }, [chain, latestRunId]);
  if (!added) return null;
  return (
    <p role="status" className="self-start rounded-full border border-accent/40 bg-accent-soft px-4 py-2 text-[13.5px] text-accent font-semibold">
      {added} new run{added === 1 ? '' : 's'} since your last visit
    </p>
  );
}
