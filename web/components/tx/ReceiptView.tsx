'use client';
import Link from 'next/link';
import {useCallback, useEffect, useRef, useState} from 'react';
import {Check, Clock, RotateCcw, X} from 'lucide-react';
import type {Receipt} from '@/lib/gno/types';
import {readClient} from '@/lib/gno/client';
import {eventLink, nextActions, suggestedFix} from '@/lib/receipt';
import {updateReceipt} from '@/lib/local';
import {networkFor} from '@/lib/network';
import {CopyButton} from '@/components/ui/CopyButton';
import {Button, buttonClass} from '@/components/ui/Button';
import {cn} from '@/lib/cn';

type View = {kind: 'checking'} | {kind: 'receipt'; receipt: Receipt} | {kind: 'waiting'} | {kind: 'unavailable'; error: string};
const WINDOW = 60000;

/** Status header, progress chips, hash, events and next actions. Polls by exact hash; never re-signs. */
export function ReceiptView({chain, hash, initial, submittedAt, compact = false}:
  {chain: string; hash: string; initial?: Receipt | null; submittedAt?: number; compact?: boolean}) {
  const [view, setView] = useState<View>(initial && initial.status !== 'not-found' ? {kind: 'receipt', receipt: initial} : {kind: 'checking'});
  const [polling, setPolling] = useState(!initial || initial.status === 'not-found');
  const started = useRef(submittedAt ?? Date.now());
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);
  const net = networkFor(chain);

  const check = useCallback(async () => {
    const r = await readClient<Receipt>(`/api/transaction?hash=${encodeURIComponent(hash)}`);
    if (!r.ok && r.status !== 404) { setView({kind: 'unavailable', error: r.error}); return 'stop'; }
    const receipt = r.ok ? r.data : null;
    if (receipt && receipt.status !== 'not-found') {
      setView({kind: 'receipt', receipt});
      updateReceipt(hash, chain, {status: receipt.status, height: receipt.height});
      return 'stop';
    }
    if (Date.now() - started.current > WINDOW) {
      setView({kind: 'receipt', receipt: {chain, hash, status: 'not-found'}});
      updateReceipt(hash, chain, {status: 'not-found'});
      return 'stop';
    }
    setView({kind: 'waiting'});
    return 'again';
  }, [hash, chain]);

  useEffect(() => {
    if (!polling) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => { if (stop) return; const next = await check(); if (next === 'again' && !stop) timer = setTimeout(loop, 3000); else setPolling(false); };
    void loop();
    return () => { stop = true; clearTimeout(timer); };
  }, [polling, check]);

  const recheck = () => { started.current = Date.now(); setView({kind: 'checking'}); setPolling(true); };
  const receipt = view.kind === 'receipt' ? view.receipt : null;
  const status = receipt?.status ?? (view.kind === 'unavailable' ? 'unavailable' : 'submitted');
  const chips = [
    {label: 'Signed', done: true},
    {label: 'Broadcast', done: true},
    {label: 'In block', done: status === 'confirmed' || status === 'failed'},
    {label: 'Executed', done: status === 'confirmed', failed: status === 'failed'},
  ];
  const header = {
    submitted: {title: 'Sent. Waiting for a block…', tone: 'text-warning', icon: <Clock size={22} aria-hidden="true" />},
    confirmed: {title: `Confirmed at block ${receipt?.height?.toLocaleString('en-US')}`, tone: 'text-verified', icon: <Check size={22} aria-hidden="true" />},
    failed: {title: `Failed at block ${receipt?.height?.toLocaleString('en-US')}`, tone: 'text-danger', icon: <X size={22} aria-hidden="true" />},
    'not-found': {title: 'Not seen yet', tone: 'text-warning', icon: <Clock size={22} aria-hidden="true" />},
    unavailable: {title: `Couldn’t reach the ${net.name} node`, tone: 'text-ink-3', icon: <Clock size={22} aria-hidden="true" />},
  }[status];
  const fix = status === 'failed' ? suggestedFix(receipt?.failure) : null;

  return (
    <div className="flex flex-col gap-6">
      <div role="status" aria-live="polite" className="flex flex-col gap-2">
        <h2 className={cn('flex items-center gap-2.5 serif font-medium tracking-[-0.02em]', compact ? 'text-[28px]' : 'text-[36px] sm:text-[44px]', header.tone)}>
          {header.icon}{view.kind === 'checking' ? 'Checking the chain…' : header.title}
        </h2>
        {status === 'failed' && <p className="text-[16px]">{receipt?.failure ?? 'Gno rejected execution.'}{fix && <span className="block text-ink-2 mt-1">{fix}</span>}</p>}
        {status === 'not-found' && <p className="text-[15px] text-ink-2">We kept the hash; check again any time. Nothing will be signed again.</p>}
        {status === 'unavailable' && <p className="text-[15px] text-ink-2">Your hash is saved in this browser. {view.kind === 'unavailable' ? view.error : ''}</p>}
        {status === 'submitted' && <p className="text-[15px] text-ink-2">Checking by exact hash every few seconds for up to a minute.</p>}
      </div>

      <ol aria-label="Progress" className="flex flex-wrap gap-2">
        {chips.map(c => (
          <li key={c.label} className={cn('h-9 px-3.5 rounded-full border inline-flex items-center gap-1.5 text-[13px] font-semibold',
            c.failed ? 'border-danger/45 text-danger bg-danger-soft' : c.done ? 'border-verified/45 text-verified bg-verified-soft' : 'border-line-strong text-ink-3')}>
            {c.failed ? <X size={14} aria-hidden="true" /> : c.done ? <Check size={14} aria-hidden="true" /> : <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
            {c.label}<span className="sr-only">{c.failed ? ': failed' : c.done ? ': done' : ': pending'}</span>
          </li>
        ))}
      </ol>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[14px] rounded-[22px] border border-line bg-surface p-5">
        <dt className="text-ink-3">Hash</dt>
        <dd className="flex items-center gap-1 min-w-0"><span className="font-mono text-[12.5px] break-all">{hash}</span><CopyButton value={hash} label="Copy hash" /></dd>
        <dt className="text-ink-3">Chain</dt><dd className="font-mono text-[13px]">{chain} · {net.name}</dd>
        {receipt?.height != null && <><dt className="text-ink-3">Block</dt><dd className="font-mono text-[13px]">{receipt.height.toLocaleString('en-US')}{receipt.index != null ? ` · index ${receipt.index}` : ''}</dd></>}
        {receipt?.failureCode && <><dt className="text-ink-3">Error type</dt><dd className="font-mono text-[13px]">{receipt.failureCode}</dd></>}
        {(receipt?.events?.length ?? 0) > 0 && <>
          <dt className="text-ink-3">Events</dt>
          <dd className="flex flex-col gap-1.5">
            {receipt!.events!.map(e => {
              const link = eventLink(chain, e);
              return <span key={e.index} className="text-[13.5px]"><span className="font-mono text-[12.5px] text-ink-2">{e.type}</span>{link && <> · <Link href={link.href} className="link text-accent font-semibold">{link.label}</Link></>}</span>;
            })}
          </dd>
        </>}
      </dl>

      {receipt?.status === 'confirmed' && nextActions(chain, receipt).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {nextActions(chain, receipt).map((a, i) => <Link key={a.href} href={a.href} className={buttonClass(i === 0 ? 'primary' : 'secondary', 'md')}>{a.label}</Link>)}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {(status === 'not-found' || status === 'unavailable') && <Button variant="secondary" size="md" onClick={recheck} icon={<RotateCcw size={16} aria-hidden="true" />}>Check again</Button>}
        <CopyButton value={`${origin}/tx/${chain}/${hash}`} label="Copy receipt link" showLabel />
      </div>
      <p className="text-[12.5px] text-ink-3">
        Checked against the {net.name} node by exact hash: the raw transaction’s SHA-256 must equal this ID.{receipt?.source === 'saved-index' ? ' This receipt came from the saved evidence index because the node no longer serves it.' : ''}
      </p>
    </div>
  );
}
