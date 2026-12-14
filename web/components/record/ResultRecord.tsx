import Link from 'next/link';
import type {ReactNode} from 'react';
import {RingSeal} from '@/components/brand/RingSeal';
import {ReplayStamp} from '@/components/brand/ReplayStamp';
import {cn} from '@/lib/cn';
import {formatMilli, recordNumber, shortAddress, unitLabel} from '@/lib/format';
import {networkFor} from '@/lib/network';

export type RecordState = 'recorded' | 'preview' | 'replaying' | 'match' | 'mismatch' | 'unavailable';

export interface RecordData {
  kind: 'run' | 'compute-run' | 'preview';
  id: number | null;
  chain: string;
  dataset: string;
  method: string;
  /** "mean", "peak" or "composed". */
  methodLabel: string;
  milli: number | null;
  unit?: string | null;
  formula: string;
  pinned: number | null;
  revisions: number[][];
  runner?: string | null;
  block?: number | null;
  isFork?: boolean;
}

export interface ResultRecordProps {
  data: RecordData;
  state?: RecordState;
  variant?: 'hero' | 'card' | 'compact';
  /** Realm replay value, shown when it differs. */
  replayMilli?: number | null;
  href?: string;
  /** Show the stamp on a match. The caller guarantees the match came from the realm. */
  stamp?: boolean;
  stampDelay?: number;
  drawSeal?: boolean;
  className?: string;
  footerExtra?: ReactNode;
}

function StatusPill({state, replayMilli, chain}: {state: RecordState; replayMilli?: number | null; chain: string}) {
  const map: Record<RecordState, {text: string; cls: string}> = {
    recorded: {text: 'Recorded', cls: 'border-paper-line text-paper-ink-2'},
    preview: {text: 'Preview · not recorded', cls: 'border-paper-warning/50 text-paper-warning'},
    replaying: {text: 'Replaying in Gno…', cls: 'border-paper-accent/50 text-paper-accent'},
    match: {text: 'Replayed · match', cls: 'border-paper-verified/50 text-paper-verified'},
    mismatch: {text: `Replay differs: got ${replayMilli == null ? '—' : formatMilli(replayMilli)}`, cls: 'border-paper-danger/50 text-paper-danger'},
    unavailable: {text: `Could not read this run from ${networkFor(chain).name}`, cls: 'border-paper-line text-paper-ink-2'},
  };
  const {text, cls} = map[state];
  return <span className={cn('font-mono text-[11px] px-2.5 py-1 rounded-full border whitespace-nowrap', cls)}>{text}</span>;
}

function Field({label, children, title}: {label: string; children: ReactNode; title?: string}) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <span className="eyebrow !text-[10px] text-paper-ink-2">{label}</span>
      <span className="font-mono text-[12.5px] truncate" title={title}>{children}</span>
    </div>
  );
}

/** The Result Record: a number, the exact revision and method behind it, who recorded it and when. */
export function ResultRecord({data, state = 'recorded', variant = 'hero', replayMilli, href, stamp = true, stampDelay = 600, drawSeal = false, className, footerExtra}: ResultRecordProps) {
  const network = networkFor(data.chain);
  const preview = state === 'preview';
  const unavailable = state === 'unavailable';
  const number = data.milli == null ? '—' : formatMilli(data.milli);
  const unit = unitLabel(data.unit);
  const eyebrow = data.kind === 'preview' || data.id == null ? 'Preview' :
    `${data.kind === 'compute-run' ? 'Composed record' : 'Result record'} · ${recordNumber(data.id)}`;

  if (variant === 'compact') {
    return (
      <div className={cn('flex items-center gap-4 rounded-[14px] bg-paper text-paper-ink px-4 py-3 on-paper', preview && 'border border-dashed border-paper-warning/60', className)}>
        <span className="eyebrow text-paper-ink-2 shrink-0">{eyebrow}</span>
        <span className="font-semibold truncate">{data.dataset} · {data.methodLabel}</span>
        <span className="serif tabular text-2xl ml-auto">{number}</span>
        <StatusPill state={state} replayMilli={replayMilli} chain={data.chain} />
      </div>
    );
  }

  const hero = variant === 'hero';
  const body = (
    <article aria-label={data.id ? `Result record for run ${data.id}` : 'Preview result'}
      className={cn('on-paper relative overflow-hidden bg-paper text-paper-ink flex flex-col',
        hero ? 'rounded-[24px] p-6 sm:p-7 gap-[18px] shadow-[var(--shadow-float)]' : 'rounded-[22px] p-5 sm:p-6 gap-4',
        preview && 'border-2 border-dashed border-paper-warning/60',
        unavailable && 'opacity-80 grayscale',
        data.isFork && !hero && 'ring-1 ring-fork/60',
        className)}>
      <div className="flex justify-between items-start gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="eyebrow text-paper-ink-2">{eyebrow}</span>
          <span className="font-bold text-[17px] truncate">{data.dataset} · {data.methodLabel}</span>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {data.pinned != null && <span className="font-mono text-[11px] px-2.5 py-1 rounded-full border border-paper-line text-paper-ink-2">Pinned · v{data.pinned}</span>}
          {(state !== 'recorded' || !hero) && <StatusPill state={state} replayMilli={replayMilli} chain={data.chain} />}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <span className={cn('serif tabular font-medium leading-[.9] tracking-[-0.04em]',
            hero ? 'text-[60px] sm:text-[80px] lg:text-[88px]' : 'text-[44px] sm:text-[56px]')}>
            {number}{unit && unit !== 'dimensionless' && <span className="text-[.32em] tracking-normal text-paper-ink-2 ml-2 font-sans align-baseline">{unit}</span>}
          </span>
          <span className="text-sm text-paper-ink-2">{data.formula}</span>
        </div>
        <RingSeal datasetId={data.dataset} revisions={unavailable ? [] : data.revisions} pinned={data.pinned}
          size={hero ? 168 : 112} draw={drawSeal} scanning={state === 'replaying'} className={hero ? 'hidden xs:block w-[96px] h-[96px] sm:w-[150px] sm:h-[150px]' : 'hidden sm:block'} />
      </div>
      {hero && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-paper-line pt-3.5">
          <Field label="Method">{data.method}</Field>
          <Field label="Recorded by" title={data.runner ?? undefined}>{preview ? 'Not recorded' : shortAddress(data.runner)}</Field>
          <Field label="Block">{preview ? '—' : data.block != null ? data.block.toLocaleString('en-US') : 'Not indexed'}</Field>
          <Field label="Chain">{network.kind === 'mainnet' ? network.chain : `${data.chain} · ${network.dataLabel}`}</Field>
        </div>
      )}
      {!hero && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-paper-line pt-3 font-mono text-[12px] text-paper-ink-2">
          <span>{data.method}</span>
          {data.runner && <span title={data.runner}>{shortAddress(data.runner)}</span>}
          {data.block != null && <span>block {data.block.toLocaleString('en-US')}</span>}
          <span>{network.dataLabel}</span>
        </div>
      )}
      {footerExtra}
    </article>
  );
  const showStamp = stamp && state === 'match';
  return (
    <div className="relative">
      {href ? <Link href={href} className="block rounded-[24px] transition-transform duration-[120ms] hover:-translate-y-0.5">{body}</Link> : body}
      {showStamp && (
        <ReplayStamp size={hero ? 124 : 84} delay={stampDelay}
          className={cn('absolute pointer-events-none drop-shadow-[0_4px_0_rgba(14,122,85,.15)]', hero ? '-right-3 -bottom-10 sm:-right-8' : '-right-3 -bottom-6')} />
      )}
    </div>
  );
}

export function RecordSkeleton({variant = 'hero'}: {variant?: 'hero' | 'card'}) {
  return (
    <div aria-busy="true" aria-label="Loading result record" className={cn('rounded-[24px] bg-paper p-7 flex flex-col gap-5', variant === 'hero' ? 'min-h-[330px]' : 'min-h-[220px]')}>
      <div className="h-3 w-40 rounded bg-paper-line" />
      <div className="h-4 w-56 rounded bg-paper-line" />
      <div className="h-20 w-64 rounded-lg bg-paper-line mt-2" />
      <div className="h-3 w-44 rounded bg-paper-line" />
    </div>
  );
}
