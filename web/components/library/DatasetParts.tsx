import Link from 'next/link';
import {GitFork} from 'lucide-react';
import type {RevisionEntry} from '@/lib/data/dataset';
import type {RecordRow} from '@/lib/data/library';
import type {ComputeMethod, Model} from '@/lib/gno/types';
import {CopyButton} from '@/components/ui/CopyButton';
import {formatInteger, formatMilli, shortAddress, shortHash} from '@/lib/format';
import {infixProgram} from '@/lib/compute';
import {cn} from '@/lib/cn';

/** v1, v2 … with block, count, sum, peak and author. Each entry pins that revision. */
export function RevisionTimeline({chain, id, revisions, selected, hrefFor}:
  {chain: string; id: string; revisions: RevisionEntry[]; selected: number; hrefFor: (v: number) => string}) {
  return (
    <ol aria-label="Revisions, newest first" className="relative flex flex-col gap-3 before:absolute before:left-[19px] before:top-4 before:bottom-4 before:w-px before:bg-line-strong">
      {[...revisions].reverse().map(r => {
        const on = r.version === selected;
        return (
          <li key={r.version} className="relative">
            <Link href={hrefFor(r.version)} scroll={false} aria-current={on ? 'true' : undefined}
              className={cn('flex gap-4 rounded-2xl border p-4 transition-colors', on ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-ink-3')}>
              <span className={cn('relative z-[1] size-10 shrink-0 rounded-full grid place-items-center font-mono text-[13px] font-semibold border',
                on ? 'bg-accent text-accent-ink border-accent' : 'bg-bg border-line-strong')}>v{r.version}</span>
              <span className="flex flex-col gap-1 min-w-0">
                <span className="font-semibold text-[15px]">{r.block != null ? `Block ${r.block.toLocaleString('en-US')}` : 'Block not in the index'}{on && <span className="text-accent font-mono text-[11px] uppercase tracking-[.1em] ml-2">Pinned</span>}</span>
                <span className="font-mono text-[12.5px] text-ink-2">
                  {r.count} value{r.count === 1 ? '' : 's'} · sum {formatInteger(r.sum)} · peak {r.peak == null ? '—' : formatInteger(r.peak)}{r.unit ? ` ${r.unit}` : ''}
                </span>
                <span className="text-[12.5px] text-ink-3">by <span className="font-mono" title={r.author}>{shortAddress(r.author)}</span>{r.license ? ` · ${r.license}` : ''}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function Documentation({r, chain, id}: {r: RevisionEntry; chain: string; id: string}) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[14px]">
      <dt className="text-ink-3">Unit</dt><dd>{r.unit ?? <span className="text-ink-3">Not documented</span>}</dd>
      <dt className="text-ink-3">Source</dt>
      <dd className="break-all">{r.source ? (r.source.startsWith('https://') ? <a href={r.source} rel="noopener noreferrer nofollow" className="link font-mono text-[13px]">{r.source}</a> : <span className="font-mono text-[13px]">{r.source}</span>) : <span className="text-ink-3">Not documented</span>}</dd>
      <dt className="text-ink-3">License</dt><dd>{r.license ?? <span className="text-ink-3">Not documented</span>}</dd>
      <dt className="text-ink-3">SHA-256</dt>
      <dd className="flex items-center gap-1 min-w-0">{r.sha256 ? <><span className="font-mono text-[12.5px] truncate" title={r.sha256}>{shortHash(r.sha256, 16, 8)}</span><CopyButton value={r.sha256} label="Copy digest" /></> : <span className="text-ink-3">Manifest unavailable</span>}</dd>
      {r.hash && <><dt className="text-ink-3">Transaction</dt><dd><Link className="link font-mono text-[13px]" href={`/tx/${chain}/${r.hash}`}>{shortHash(r.hash, 8, 6)}</Link></dd></>}
      <dt className="text-ink-3">Manifest</dt><dd><a className="link text-[13.5px]" href={`/api/dataset-manifest?id=${encodeURIComponent(id)}&version=${r.version}`}>Open JSON</a></dd>
    </dl>
  );
}

export function MethodsOn({chain, models, computeMethods}: {chain: string; models: Model[]; computeMethods: ComputeMethod[]}) {
  const items = [
    ...models.map(m => ({key: 'm' + m.id, href: `/m/${chain}/${m.id}`, id: m.id, what: m.algorithm, parent: m.parent, owner: m.owner})),
    ...computeMethods.map(m => ({key: 'c' + m.id, href: `/c/${chain}/${m.id}`, id: m.id, what: `composed · ${infixProgram(m.program)} · v${m.version}`, parent: m.parent, owner: m.owner})),
  ];
  if (!items.length) return <p className="text-[14.5px] text-ink-2">No method reads this dataset yet. <Link href="/contribute?action=create" className="link text-accent">Create the first one</Link>.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map(m => (
        <li key={m.key}>
          <Link href={m.href} className={cn('h-full flex flex-col gap-1.5 rounded-2xl border p-4 bg-surface hover:border-ink-3 transition-colors', m.parent ? 'border-fork/45' : 'border-line')}>
            <span className="flex items-center gap-2 font-mono font-semibold text-[14px]">{m.parent && <GitFork size={14} className="text-fork" aria-hidden="true" />}{m.id}</span>
            <span className="text-[13px] text-ink-2">{m.what}{m.parent ? ` · fork of ${m.parent}` : ''}</span>
            <span className="text-[12px] text-ink-3 font-mono" title={m.owner}>{shortAddress(m.owner)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function RunsByRevision({runs, latest}: {runs: RecordRow[]; latest: number}) {
  if (!runs.length) return <p className="text-[14.5px] text-ink-2">No runs recorded on this dataset yet. <Link href="/contribute?action=record" className="link text-accent">Record one</Link>.</p>;
  const versions = Array.from({length: latest}, (_, i) => latest - i);
  return (
    <div className="relative rounded-[22px] border border-line overflow-x-auto scrollbox">
      <table className="w-full min-w-[560px] text-[14px]">
        <caption className="sr-only">Runs on this dataset, grouped by the revision each one read.</caption>
        <thead className="bg-surface text-left text-[12.5px] text-ink-2">
          <tr className="border-b border-line"><th scope="col" className="px-4 h-11">Revision</th><th scope="col" className="px-4">Run</th><th scope="col" className="px-4">Method</th><th scope="col" className="px-4 text-right">Value</th><th scope="col" className="px-4 text-right">Replay</th></tr>
        </thead>
        <tbody>
          {versions.flatMap(v => runs.filter(r => r.version === v).map((r, i) => (
            <tr key={`${r.kind}${r.id}`} className="border-b border-line last:border-0">
              <td className="px-4 py-2.5 font-mono text-[13px]">{i === 0 ? `v${v}` : ''}</td>
              <td className="px-4 py-2.5"><Link className="link" href={r.kind === 'run' ? `/r/${r.chain}/${r.id}` : `/cr/${r.chain}/${r.id}`}>{r.kind === 'run' ? 'Run' : 'Composed run'} {r.id}</Link></td>
              <td className="px-4 py-2.5 font-mono text-[13px]">{r.method}</td>
              <td className="px-4 py-2.5 text-right serif tabular text-[17px]">{formatMilli(r.milli)}</td>
              <td className={cn('px-4 py-2.5 text-right text-[12.5px]', r.replay === 'match' ? 'text-verified' : r.replay === 'mismatch' ? 'text-danger' : 'text-ink-3')}>
                {r.replay === 'match' ? 'Match' : r.replay === 'mismatch' ? 'Differs' : 'Not checked'}</td>
            </tr>
          )))}
        </tbody>
      </table>
    </div>
  );
}
