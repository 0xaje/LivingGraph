'use client';
import Link from 'next/link';
import {useMemo, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {Segmented} from '@/components/ui/Segmented';
import {RingSeal} from '@/components/brand/RingSeal';
import {Scramble} from '@/components/ui/Scramble';
import {formatDelta, formatMilli, shortAddress} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {cn} from '@/lib/cn';
import type {HomeData} from '@/lib/data/home';

export function TryIt({data, chain}: {data: NonNullable<HomeData['tryIt']>; chain: string}) {
  const [revision, setRevision] = useState(String(data.revisions[0].version));
  const [method, setMethod] = useState(data.methods[0].id);
  const combo = data.combos.find(c => c.key === `${revision}:${method}`)!;
  const first = data.combos[0];
  const base = data.methods[0];
  const other = data.methods.find(m => m.id !== method)!;
  const net = networkFor(chain);

  const caption = useMemo(() => {
    const rev0 = data.revisions[0].version;
    const sameRevBase = data.combos.find(c => c.key === `${revision}:${base.id}`)!;
    if (combo.key === first.key) return `This is the first recorded result: ${data.dataset} v${rev0}, computed by ${first.method}.`;
    if (!combo.recorded) return `${other ? method : ''} on v${revision} was never recorded, so the value is computed in your browser and is not a record.`;
    if (method === base.id) return `Changed: the data revision (v${rev0} → v${revision}). Held fixed: the method. The correction alone moved the answer by ${formatDelta(combo.milli - first.milli)}.`;
    return `Changed: the method (${base.id} → ${method}${data.methods.find(m => m.id === method)?.fork ? ', a fork by another author' : ''}). Held fixed: revision v${revision}. The method alone moves it ${formatDelta(combo.milli - sameRevBase.milli)} from the v${revision} ${base.label.toLowerCase()}.`;
  }, [combo, first, base, method, revision, data, other]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-[22px] border border-line bg-bg p-6 sm:p-8 flex flex-col gap-7">
        <fieldset className="flex flex-col gap-3">
          <legend className="eyebrow text-ink-2 mb-3">Data revision</legend>
          <Segmented size="card" label="Data revision" layoutId="try-rev" value={revision} onChange={setRevision}
            options={data.revisions.map(r => ({value: String(r.version), label: <>v{r.version} · {r.label}</>, sub: r.values.join(', ')}))} />
        </fieldset>
        <fieldset className="flex flex-col gap-3">
          <legend className="eyebrow text-ink-2 mb-3">Method</legend>
          <Segmented size="card" label="Method" layoutId="try-method" value={method} onChange={setMethod}
            options={data.methods.map(m => ({value: m.id, tone: m.fork ? 'fork' as const : 'accent' as const,
              label: <>{m.label}{m.fork && <span className="font-mono text-[10px] text-fork border border-fork/40 px-1.5 rounded-full">FORK</span>}</>,
              sub: <span title={m.author}>{m.id} · {shortAddress(m.author)}</span>}))} />
        </fieldset>
        <div className="border-t border-line pt-5 flex flex-col gap-1.5">
          <span className="eyebrow text-ink-3">What changed</span>
          <p aria-live="polite" className="text-[15px] leading-relaxed text-ink-2">{caption}</p>
        </div>
      </div>
      <div className={cn('on-paper rounded-[22px] bg-paper text-paper-ink p-6 sm:p-8 flex flex-col gap-5 relative overflow-hidden',
        !combo.recorded && 'border-2 border-dashed border-paper-warning/60')}>
        <div className="flex justify-between items-center gap-3">
          <span className="eyebrow text-paper-ink-2">{combo.recorded ? `Run ${combo.runId} · recorded` : 'Browser preview'}</span>
          <span className={cn('font-mono text-[11px] px-2.5 py-1 rounded-full border',
            combo.recorded ? (combo.matches ? 'border-paper-verified/50 text-paper-verified' : 'border-paper-line text-paper-ink-2') : 'border-paper-warning/50 text-paper-warning')}>
            {combo.recorded ? (combo.matches ? 'Replayed · match' : combo.matches === false ? 'Replay differs' : 'Recorded') : 'Preview · not recorded'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex flex-col gap-2">
            <Scramble text={formatMilli(combo.milli)} className="serif tabular text-[68px] sm:text-[96px] leading-[.9] font-medium tracking-[-0.04em]" />
            <span className="text-sm text-paper-ink-2">{combo.formula}</span>
          </div>
          <RingSeal datasetId={data.dataset} revisions={data.seals} pinned={Number(revision)} size={150} />
        </div>
        <div className="flex flex-wrap gap-2.5 border-t border-paper-line pt-4 font-mono text-[12px]">
          <span className="px-2.5 py-1.5 rounded-lg bg-paper-line">Δ vs first record {formatDelta(combo.milli - first.milli)}</span>
          <span className="px-2.5 py-1.5 rounded-lg bg-paper-line">Pinned {data.dataset} v{revision}</span>
          {combo.runId && <Link href={`/r/${chain}/${combo.runId}`} className="ml-auto inline-flex items-center gap-1.5 px-2.5 min-h-11 sm:min-h-0 py-1.5 font-sans font-semibold text-[13px] text-paper-accent">Open run {combo.runId} <ArrowRight size={14} aria-hidden="true" /></Link>}
        </div>
      </div>
      <p className="lg:col-span-2 text-[12.5px] text-ink-3">
        Values come from runs recorded on {net.name}{net.kind !== 'mainnet' ? ` (${net.dataLabel.toLowerCase()})` : ''}.
        {data.combos.some(c => !c.recorded) && ' A combination nobody recorded is computed in your browser and labelled Preview.'}
      </p>
    </div>
  );
}
