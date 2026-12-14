'use client';
import {useState} from 'react';
import {Code2, Download, Link2, RotateCcw, Share2, Calculator} from 'lucide-react';
import {ResultRecord, type RecordData, type RecordState} from './ResultRecord';
import {Button, buttonClass} from '@/components/ui/Button';
import {Dialog} from '@/components/ui/Dialog';
import {CopyButton} from '@/components/ui/CopyButton';
import {toast} from '@/components/ui/Toast';
import {readClient} from '@/lib/gno/client';
import {calculateProgram, classicMilli, programOperators, type InputSeries} from '@/lib/compute';
import {formatMilli} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {useNetwork} from '@/components/site/NetworkProvider';
import {cn} from '@/lib/cn';
import type {ComputeMethod, ComputeRead, ComputeReplay, Replay} from '@/lib/gno/types';

type Phase = 'idle' | 'running' | 'match' | 'mismatch' | 'unavailable';
export type BrowserCalc =
  | {type: 'classic'; algorithm: 'mean' | 'peak'; values: number[]}
  | {type: 'composed'; root: string; methods: Pick<ComputeMethod, 'id' | 'dataset' | 'version' | 'program' | 'unit'>[]; inputs: [string, InputSeries][]};

export function ReplayPanel({record, calc, proofAvailable, origin}: {record: RecordData; calc: BrowserCalc; proofAvailable: boolean; origin: string}) {
  const {report} = useNetwork();
  const [gno, setGno] = useState<{phase: Phase; milli?: number; height?: number; error?: string}>({phase: 'idle'});
  const [browser, setBrowser] = useState<{phase: Phase; milli?: number; error?: string}>({phase: 'idle'});
  const [share, setShare] = useState(false);
  const [embed, setEmbed] = useState(false);
  const composed = record.kind === 'compute-run';
  // A realm operator is Gno code: only the chain replay recomputes a program that calls one.
  const chainOnly = calc.type === 'composed' ? [...new Set(calc.methods.flatMap(m => programOperators(m.program)))] : [];
  const net = networkFor(record.chain);
  const path = composed ? `/cr/${record.chain}/${record.id}` : `/r/${record.chain}/${record.id}`;
  const url = origin + path;
  const image = `/og/${composed ? 'cr' : 'r'}/${record.chain}/${record.id}`;

  async function replay() {
    if (gno.phase === 'running' || record.id == null) return;
    setGno({phase: 'running'});
    const started = Date.now();
    if (composed) {
      const r = await readClient<ComputeRead<ComputeReplay>>(`/api/compute?kind=replay&id=${record.id}`);
      if (!r.ok) return setGno({phase: 'unavailable', error: r.error});
      report(r.data.observedHeight);
      const ok = r.data.item.matches && r.data.item.milli === record.milli;
      setGno({phase: ok ? 'match' : 'mismatch', milli: r.data.item.milli, height: r.data.observedHeight});
    } else {
      const r = await readClient<Replay>(`/api/replay?id=${record.id}`);
      if (!r.ok) return setGno({phase: 'unavailable', error: r.error});
      report(null);
      const ok = r.data.matches && r.data.milli === record.milli;
      setGno({phase: ok ? 'match' : 'mismatch', milli: r.data.milli});
    }
    void started;
  }

  function recalc() {
    setBrowser({phase: 'running'});
    try {
      const milli = calc.type === 'classic' ? classicMilli(calc.algorithm, calc.values)
        : calculateProgram(calc.root, new Map(calc.methods.map(m => [m.id, m])), new Map(calc.inputs)).milli;
      setBrowser({phase: milli === record.milli ? 'match' : 'mismatch', milli});
    } catch (e) {
      setBrowser({phase: 'unavailable', error: (e as Error).message});
    }
  }

  const state: RecordState = gno.phase === 'running' ? 'replaying' : gno.phase === 'match' ? 'match' : gno.phase === 'mismatch' ? 'mismatch' : gno.phase === 'unavailable' ? 'recorded' : 'recorded';
  const pinnedLabel = `v${record.pinned}`;
  const gnoText = gno.phase === 'idle' ? 'Not run in this session yet' : gno.phase === 'running' ? `Asking the realm to recompute against ${pinnedLabel}…` :
    gno.phase === 'match' ? `${formatMilli(gno.milli!)} · matches the record${gno.height ? ` · read at block ${gno.height}` : ''}` :
    gno.phase === 'mismatch' ? `${formatMilli(gno.milli!)} · differs from the recorded ${formatMilli(record.milli ?? 0)}` : `Unavailable now: ${gno.error}`;
  const brText = chainOnly.length ? `Not available: this program calls ${chainOnly.map(o => 'x:' + o).join(', ')}, an operator written in Gno. Only the chain replay recomputes it.` :
    browser.phase === 'idle' ? 'Recalculate from the pinned observations, in this browser' : browser.phase === 'running' ? 'Calculating…' :
    browser.phase === 'match' ? `${formatMilli(browser.milli!)} · matches, from the pinned observations` :
    browser.phase === 'mismatch' ? `${formatMilli(browser.milli!)} · differs from the record` : `Could not calculate: ${browser.error}`;
  const tone = (p: Phase) => p === 'match' ? 'text-verified' : p === 'mismatch' ? 'text-danger' : p === 'unavailable' ? 'text-warning' : 'text-ink-2';
  const badge = `[![Reproducible · ${record.method} v${record.pinned} · ${formatMilli(record.milli ?? 0)}](${origin}/embed/r/${record.chain}/${record.id}/badge.svg)](${url})`;
  const iframe = `<iframe src="${origin}/embed/${composed ? 'cr' : 'r'}/${record.chain}/${record.id}" width="420" height="120" style="border:0" title="LivingGraph record ${record.id}"></iframe>`;

  return (
    <div className="flex flex-col gap-6">
      <div className="pb-6 sm:pb-8"><ResultRecord data={record} state={state} replayMilli={gno.milli} drawSeal stampDelay={0} /></div>
      <div className="flex flex-wrap gap-2.5">
        <Button size="lg" onClick={replay} busy={gno.phase === 'running'} icon={<RotateCcw size={18} aria-hidden="true" />}>
          {gno.phase === 'running' ? 'Replaying in Gno…' : gno.phase === 'idle' ? 'Replay in Gno' : 'Replay again'}
        </Button>
        {!chainOnly.length && <Button size="lg" variant="secondary" onClick={recalc} icon={<Calculator size={18} aria-hidden="true" />}>Reproduce in browser</Button>}
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyButton value={url} label="Copy link" showLabel />
        <Button variant="ghost" size="sm" onClick={() => setShare(true)} icon={<Share2 size={16} aria-hidden="true" />} className="border border-line-strong">Share image</Button>
        <Button variant="ghost" size="sm" onClick={() => setEmbed(true)} icon={<Code2 size={16} aria-hidden="true" />} className="border border-line-strong">Embed badge</Button>
        {proofAvailable ? (
          <a href={`/api/run-proof?id=${record.id}&kind=${composed ? 'compute-run' : 'run'}&download=1`} className={buttonClass('ghost', 'sm', 'border border-line-strong')}
            onClick={() => toast({text: 'Downloading the portable proof', tone: 'info'})}><Download size={16} aria-hidden="true" />Download proof</a>
        ) : (
          <span className="inline-flex items-center gap-2 h-11 px-4 rounded-full border border-dashed border-line-strong text-sm text-ink-3" title="The evidence index has not indexed this run">
            <Download size={16} aria-hidden="true" />Proof not indexed yet
          </span>
        )}
      </div>
      <section aria-label="Replay status" className={cn('rounded-[20px] border bg-surface p-5 flex flex-col gap-4 transition-colors', gno.phase === 'match' ? 'border-verified/40' : 'border-line')}>
        {[['Replay in Gno', gnoText, gno.phase], ['Browser recalculation', brText, browser.phase]].map(([label, text, phase]) => (
          <div key={label} className="flex items-start gap-3">
            <span aria-hidden="true" className={cn('mt-1.5 size-2 rounded-full shrink-0', phase === 'match' ? 'bg-verified' : phase === 'mismatch' ? 'bg-danger' : phase === 'running' ? 'bg-accent animate-pulse' : phase === 'unavailable' ? 'bg-warning' : 'bg-ink-3')} />
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-semibold">{label}</span>
              <span role="status" aria-live="polite" className={cn('text-[14px]', tone(phase as Phase))}>{text}</span>
            </div>
          </div>
        ))}
        <p className="text-[12px] text-ink-3 border-t border-line pt-3">Replays read {net.name}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}. Read-only: no wallet, no fee, nothing is written.</p>
      </section>

      {/* Mobile sticky actions */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] backdrop-blur-[14px] px-4 py-3 flex gap-2.5">
        <Button onClick={replay} busy={gno.phase === 'running'} className="flex-1" icon={<RotateCcw size={17} aria-hidden="true" />}>Replay in Gno</Button>
        <Button variant="secondary" onClick={() => setShare(true)} icon={<Share2 size={17} aria-hidden="true" />}>Share</Button>
      </div>

      <Dialog open={share} onOpenChange={setShare} title="Share this record" description="The share image draws this record with its real values and network label." wide>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={`Share image for record ${record.id}: ${formatMilli(record.milli ?? 0)}`} className="w-full rounded-2xl border border-line aspect-[1200/630] bg-surface-2" />
        <div className="flex flex-wrap gap-2">
          <CopyButton value={url} label="Copy link" showLabel />
          <a href={image} download={`livinggraph-${record.chain}-${record.id}.png`} className={buttonClass('secondary', 'sm')}><Download size={16} aria-hidden="true" />Download image</a>
        </div>
      </Dialog>
      <Dialog open={embed} onOpenChange={setEmbed} title="Embed the reproducible badge" description="The badge links to this record and reads Not verified if a replay fails." wide>
        <div className="flex flex-col gap-3">
          <span className="eyebrow text-ink-3">Markdown</span>
          <div className="relative rounded-2xl border border-line bg-bg p-4 pr-14 font-mono text-[12px] break-all">{badge}<CopyButton value={badge} label="Copy Markdown badge" className="absolute right-1.5 top-1.5" /></div>
          <span className="eyebrow text-ink-3">HTML</span>
          <div className="relative rounded-2xl border border-line bg-bg p-4 pr-14 font-mono text-[12px] break-all">{iframe}<CopyButton value={iframe} label="Copy iframe" className="absolute right-1.5 top-1.5" /></div>
          <a href={`/embed/${composed ? 'cr' : 'r'}/${record.chain}/${record.id}`} target="_blank" rel="noopener" className="link text-accent text-sm font-semibold inline-flex items-center gap-1.5 min-h-11"><Link2 size={15} aria-hidden="true" />Open the bare badge</a>
        </div>
      </Dialog>
    </div>
  );
}
