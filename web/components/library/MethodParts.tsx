import Link from 'next/link';
import {GitFork, Plus} from 'lucide-react';
import type {Model} from '@/lib/gno/types';
import type {RecordRow} from '@/lib/data/library';
import {formatMilli, shortAddress} from '@/lib/format';
import {cn} from '@/lib/cn';

/** Methods on one dataset as a tree of forks, joined by the strand; the current method is marked. */
export function ForkTree({chain, models, current}: {chain: string; models: Model[]; current: string}) {
  const byParent = new Map<string | null, Model[]>();
  const ids = new Set(models.map(m => m.id));
  for (const m of models) {
    const key = m.parent && ids.has(m.parent) ? m.parent : null;
    byParent.set(key, [...(byParent.get(key) ?? []), m]);
  }
  const render = (parent: string | null, depth: number): React.ReactNode => {
    const kids = byParent.get(parent) ?? [];
    if (!kids.length) return null;
    return (
      <ul className={cn('flex flex-col gap-2.5', depth > 0 && 'ml-5 pl-6 border-l-2 border-dashed border-fork/55 pt-2.5')}>
        {kids.map(m => (
          <li key={m.id} className="relative">
            {depth > 0 && <span aria-hidden="true" className="absolute -left-6 top-6 w-6 border-t-2 border-dashed border-fork/55" />}
            <Link href={`/m/${chain}/${m.id}`} aria-current={m.id === current ? 'page' : undefined}
              className={cn('inline-flex flex-col gap-0.5 rounded-2xl border px-4 py-2.5 min-w-[220px] transition-colors',
                m.id === current ? 'border-accent bg-accent-soft' : m.parent ? 'border-fork/45 bg-surface hover:border-fork' : 'border-line bg-surface hover:border-ink-3')}>
              <span className="flex items-center gap-1.5 font-mono font-semibold text-[14px]">{m.parent && <GitFork size={13} className="text-fork" aria-hidden="true" />}{m.id}</span>
              <span className="text-[12.5px] text-ink-3">{m.algorithm} · <span className="font-mono" title={m.owner}>{shortAddress(m.owner)}</span>{m.id === current ? ' · this method' : ''}</span>
            </Link>
            {render(m.id, depth + 1)}
          </li>
        ))}
      </ul>
    );
  };
  return <nav aria-label="Fork tree">{render(null, 0)}</nav>;
}

/** Methods × revisions. Cells link to the run recorded there; empty cells offer to record one. */
export function CompareMatrix({chain, models, runs, latest, current}: {chain: string; models: Model[]; runs: RecordRow[]; latest: number; current: string}) {
  const versions = Array.from({length: Math.min(latest, 8)}, (_, i) => latest - Math.min(latest, 8) + i + 1);
  return (
    <div className="relative rounded-[22px] border border-line overflow-x-auto scrollbox">
      <table className="w-full min-w-[520px] text-[14px]">
        <caption className="sr-only">Recorded values by method (rows) and revision (columns). Empty cells have no run yet.</caption>
        <thead className="bg-surface text-[12.5px] text-ink-2">
          <tr className="border-b border-line"><th scope="col" className="px-4 h-11 text-left">Method</th>{versions.map(v => <th key={v} scope="col" className="px-4 text-right">v{v}</th>)}</tr>
        </thead>
        <tbody>
          {models.map(m => (
            <tr key={m.id} className={cn('border-b border-line last:border-0', m.id === current && 'bg-accent-soft/50')}>
              <th scope="row" className="px-4 py-2.5 text-left font-mono text-[13px] font-semibold">
                <Link href={`/m/${chain}/${m.id}`} className={cn('link', m.parent && 'text-fork')}>{m.id}</Link>
              </th>
              {versions.map(v => {
                const run = runs.find(r => r.method === m.id && r.version === v);
                return (
                  <td key={v} className="px-4 py-2 text-right">
                    {run ? <Link href={`/r/${chain}/${run.id}`} className="serif tabular text-[18px] hover:text-accent" aria-label={`Run ${run.id}: ${formatMilli(run.milli)}`}>{formatMilli(run.milli)}</Link>
                      : <Link href={`/contribute?action=record&method=${encodeURIComponent(m.id)}&version=${v}`} className="inline-flex items-center gap-1 text-[12.5px] text-ink-3 hover:text-accent min-h-11">
                          <Plus size={13} aria-hidden="true" />Record a run<span className="sr-only"> of {m.id} on v{v}</span></Link>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
