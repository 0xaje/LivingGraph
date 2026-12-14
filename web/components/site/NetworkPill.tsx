'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {cn} from '@/lib/cn';
import {timeAgo} from '@/lib/format';
import {useNetwork} from './NetworkProvider';

/** Live dot only after a successful read in the last 60 s; otherwise grey "Stale". */
export function NetworkPill({compact = false, className}: {compact?: boolean; className?: string}) {
  const {info, height, lastReadAt, reachable} = useNetwork();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(t); }, []);
  const live = lastReadAt != null && now - lastReadAt < 60000;
  const dot = !live ? 'bg-ink-3' : info?.kind === 'mainnet' ? 'bg-verified' : info?.kind === 'testnet' ? 'bg-warning' : 'bg-verified';
  const name = info?.name ?? 'No network';
  const detail = reachable === false ? 'Unavailable' : !live ? (lastReadAt ? `Stale · last read ${timeAgo(lastReadAt, now)}` : 'Reading…') :
    height ? `block ${height.toLocaleString('en-US')}` : '';
  const label = `${name}${info && info.kind !== 'mainnet' ? `, ${info.dataLabel}` : ''}. ${detail}. Open network status.`;
  if (compact) {
    return (
      <Link href="/status" aria-label={label} title={label} className={cn('inline-grid place-items-center size-11 rounded-full border border-line', className)}>
        <span className={cn('size-2.5 rounded-full', dot, live && 'shadow-[0_0_0_4px_var(--verified-soft)]')} />
      </Link>
    );
  }
  return (
    <Link href="/status" aria-label={label} className={cn('inline-flex items-center gap-2 h-11 px-3.5 rounded-full border border-line bg-surface font-mono text-[12px] whitespace-nowrap hover:border-line-strong transition-colors', className)}>
      <span aria-hidden="true" className={cn('size-[7px] rounded-full', dot, live && 'shadow-[0_0_0_4px_var(--verified-soft)]')} />
      <span>{name}</span>
      {detail && <span className="text-ink-3 hidden xl:inline">· {detail}</span>}
    </Link>
  );
}

/** "Development data" / "Testnet" label that sits next to the network pill and on record footers. */
export function DataLabel({className}: {className?: string}) {
  const {info} = useNetwork();
  if (!info || info.kind === 'mainnet') return null;
  return <span className={cn('font-mono text-[11px] uppercase tracking-[.08em] text-warning border border-warning/40 rounded-full px-2.5 py-1 whitespace-nowrap', className)}>{info.dataLabel}</span>;
}
