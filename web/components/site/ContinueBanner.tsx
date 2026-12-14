'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useState} from 'react';
import {loadDrafts, loadReceipts} from '@/lib/local';

/** "Continue where you left off" for a saved draft or a pending hash. Stored locally, never on chain. */
export function ContinueBanner() {
  const pathname = usePathname();
  const [item, setItem] = useState<{href: string; text: string} | null>(null);
  useEffect(() => {
    if (pathname.startsWith('/contribute') || pathname.startsWith('/tx') || pathname.startsWith('/embed')) { setItem(null); return; }
    const pending = loadReceipts().find(r => r.status === 'submitted' || r.status === 'not-found');
    if (pending) { setItem({href: `/tx/${pending.chain}/${pending.hash}`, text: `A transaction from ${pending.label} is still pending`}); return; }
    const draft = loadDrafts()[0];
    setItem(draft ? {href: `/contribute?action=${draft.action}&step=prepare`, text: `Draft saved: ${draft.title}`} : null);
  }, [pathname]);
  if (!item) return null;
  return (
    <div className="border-t border-line bg-surface">
      <div className="container-lg flex items-center gap-3 py-1.5 text-[13px] text-ink-2">
        <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
        <span className="truncate">{item.text}.</span>
        <Link href={item.href} className="link text-accent font-semibold whitespace-nowrap min-h-11 inline-flex items-center">Continue where you left off</Link>
      </div>
    </div>
  );
}
