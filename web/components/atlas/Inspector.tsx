'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {ArrowRight, GitCompareArrows, Play, X} from 'lucide-react';
import type {AtlasNode} from '@/lib/atlas';
import {readClient} from '@/lib/gno/client';
import type {ComputeRead, ComputeReplay, Replay} from '@/lib/gno/types';
import {formatMilli, shortAddress, shortHash} from '@/lib/format';
import {verdict} from '@/lib/verdict';
import {RingSeal} from '@/components/brand/RingSeal';
import {Button, buttonClass} from '@/components/ui/Button';
import {Pill} from '@/components/ui/Pill';
import {cn} from '@/lib/cn';

type ReplayState = {state: 'idle'} | {state: 'busy'} | {state: 'done'; milli: number; matches: boolean; height: number | null} | {state: 'error'; error: string};

export function compareParam(n: AtlasNode) {
  return n.family === 'compute-run' ? `c${n.id}` : n.id;
}

/** Facts about the selected object, a realm replay for runs, and a one-line comparison. */
export function Inspector({node, nodes, chain, revisions, onClose, className}:
  {node: AtlasNode | null; nodes: AtlasNode[]; chain: string; revisions: Record<string, number[][]>; onClose: () => void; className?: string}) {
  const [replay, setReplay] = useState<ReplayState>({state: 'idle'});
  const [other, setOther] = useState('');
  useEffect(() => { setReplay({state: 'idle'}); setOther(''); }, [node?.key]);

  if (!node) {
    return (
      <aside aria-label="Inspector" className={cn('rounded-[22px] border border-dashed border-line-strong p-6 flex flex-col gap-2 items-start', className)}>
        <span className="eyebrow text-ink-3">Inspector</span>
        <p className="serif text-[22px]">Select a node</p>
        <p className="text-[14px] text-ink-2 leading-relaxed">Click any dataset, method or run, or move with the arrow keys and press Space. Its path through the graph lights up.</p>
      </aside>
    );
  }

  async function runReplay() {
    if (!node) return;
    setReplay({state: 'busy'});
    if (node.family === 'run') {
      const r = await readClient<Replay & {height?: number}>(`/api/replay?id=${node.id}`);
      setReplay(r.ok ? {state: 'done', milli: r.data.milli, matches: r.data.matches, height: r.data.height ?? null} : {state: 'error', error: r.error});
    } else {
      const r = await readClient<ComputeRead<ComputeReplay>>(`/api/compute?kind=replay&id=${node.id}`);
      setReplay(r.ok ? {state: 'done', milli: r.data.item.milli, matches: r.data.item.matches, height: r.data.observedHeight} : {state: 'error', error: r.error});
    }
  }

  const runs = nodes.filter(n => n.kind === 'run' && n.key !== node.key && n.dataset === node.dataset);
  const sameRevision = runs.filter(n => n.version === node.version);
  const otherRevision = runs.filter(n => n.version !== node.version);
  const picked = runs.find(n => n.key === other) ?? null;
  const v = picked && node.milli != null && picked.milli != null
    ? verdict({kind: node.family as 'run', id: Number(node.id), dataset: node.dataset, method: node.method!, version: node.version!, milli: node.milli},
      {kind: picked.family as 'run', id: Number(picked.id), dataset: picked.dataset, method: picked.method!, version: picked.version!, milli: picked.milli})
    : null;
  const kindLabel = {dataset: 'Dataset', model: 'Method', 'compute-method': 'Composed method', run: 'Run', 'compute-run': 'Composed run'}[node.family];

  return (
    <aside aria-label={`Inspector: ${node.label}`} className={cn('rounded-[22px] border border-line bg-surface p-5 sm:p-6 flex flex-col gap-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="eyebrow text-ink-3 flex items-center gap-2">{kindLabel}{node.isFork && <Pill tone="fork">Fork</Pill>}</span>
          <h2 className={cn('serif text-[26px] font-medium tracking-[-0.02em] break-words', node.kind !== 'run' && 'font-mono text-[20px]')}>{node.label}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close inspector" className="size-11 -mr-2 -mt-1 grid place-items-center rounded-full text-ink-3 hover:text-ink shrink-0"><X size={19} aria-hidden="true" /></button>
      </div>

      {node.kind === 'run' && node.milli != null && (
        <div className="on-paper rounded-2xl bg-paper text-paper-ink p-4 flex items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="serif tabular text-[44px] leading-none tracking-[-0.03em]">{formatMilli(node.milli)}</span>
            <span className="text-[13px] text-paper-ink-2">{node.sub}</span>
          </div>
          <RingSeal datasetId={node.dataset} revisions={revisions[node.dataset] ?? []} pinned={node.version} size={84} />
        </div>
      )}
      {node.kind === 'dataset' && (
        <div className="flex justify-center"><RingSeal datasetId={node.id} revisions={revisions[node.id] ?? []} pinned={node.version} size={140} tone="page" /></div>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[14px]">
        <dt className="text-ink-3">{node.kind === 'run' ? 'Recorded by' : 'Owner'}</dt>
        <dd className="font-mono text-[13px] truncate"><Link href={`/u/${node.owner}`} className="link" title={node.owner}>{shortAddress(node.owner)}</Link></dd>
        {node.kind !== 'dataset' && <><dt className="text-ink-3">Dataset</dt><dd className="font-mono text-[13px]"><Link className="link" href={`/d/${chain}/${node.dataset}`}>{node.dataset}</Link></dd></>}
        {node.version != null && <><dt className="text-ink-3">{node.kind === 'dataset' ? 'Latest' : 'Revision'}</dt><dd className="font-mono text-[13px]"><Link className="link" href={`/d/${chain}/${node.dataset}/v/${node.version}`}>v{node.version}</Link></dd></>}
        {node.kind === 'run' && node.method && <><dt className="text-ink-3">Method</dt><dd className="font-mono text-[13px]"><Link className="link" href={node.family === 'run' ? `/m/${chain}/${node.method}` : `/c/${chain}/${node.method}`}>{node.method}</Link></dd></>}
        {node.parent && <><dt className="text-ink-3">Forked from</dt><dd className="font-mono text-[13px]"><Link className="link text-fork" href={node.family === 'model' ? `/m/${chain}/${node.parent}` : `/c/${chain}/${node.parent}`}>{node.parent}</Link></dd></>}
        <dt className="text-ink-3">Block</dt>
        <dd className="font-mono text-[13px]">{node.block != null ? node.block.toLocaleString('en-US') : 'Not in the index'}</dd>
        {node.hash && <><dt className="text-ink-3">Transaction</dt><dd className="font-mono text-[13px] truncate"><Link className="link" href={`/tx/${chain}/${node.hash}`}>{shortHash(node.hash, 6, 4)}</Link></dd></>}
      </dl>

      {node.kind === 'run' && (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="md" busy={replay.state === 'busy'} icon={<Play size={16} aria-hidden="true" />} onClick={runReplay}>Replay in Gno</Button>
            <Link href={node.href} className={buttonClass('primary', 'md')}>Open record <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <p role="status" className="text-[13.5px] min-h-5">
            {replay.state === 'busy' && <span className="text-accent">Replaying in Gno…</span>}
            {replay.state === 'done' && (replay.matches
              ? <span className="text-verified font-semibold">{formatMilli(replay.milli)} · matches the record{replay.height ? ` · read at block ${replay.height}` : ''}</span>
              : <span className="text-danger font-semibold">Replay differs: got {formatMilli(replay.milli)}</span>)}
            {replay.state === 'error' && <span className="text-ink-2">{replay.error}</span>}
          </p>
        </div>
      )}
      {node.kind !== 'run' && <Link href={node.href} className={buttonClass('primary', 'md', 'self-start')}>Open {node.kind === 'dataset' ? 'dataset' : 'method'} <ArrowRight size={16} aria-hidden="true" /></Link>}

      {node.kind === 'run' && runs.length > 0 && (
        <div className="border-t border-line pt-4 flex flex-col gap-2.5">
          <label htmlFor="compare-with" className="text-[13px] font-semibold text-ink-2">Compare on v{node.version} with</label>
          <select id="compare-with" value={other} onChange={e => setOther(e.target.value)}
            className="h-11 rounded-xl border border-line-strong bg-bg px-3 text-[14px]">
            <option value="">Choose a run</option>
            {sameRevision.length > 0 && <optgroup label={`Same revision (v${node.version})`}>{sameRevision.map(n => <option key={n.key} value={n.key}>{n.label} · {n.method} · {formatMilli(n.milli!)}</option>)}</optgroup>}
            {otherRevision.length > 0 && <optgroup label="Other revisions">{otherRevision.map(n => <option key={n.key} value={n.key}>{n.label} · {n.method} v{n.version} · {formatMilli(n.milli!)}</option>)}</optgroup>}
          </select>
          {v && picked && (
            <div role="status" className="rounded-2xl bg-surface-2 p-4 flex flex-col gap-3">
              <p className="text-[14.5px] leading-relaxed">{v.line}</p>
              <Link href={`/compare?a=${compareParam(node)}&b=${compareParam(picked)}`} className="text-[14px] font-semibold text-accent inline-flex items-center gap-1.5 min-h-11 self-start">
                <GitCompareArrows size={16} aria-hidden="true" />Open side by side</Link>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
