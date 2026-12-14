import Link from 'next/link';
import {ExternalLink} from 'lucide-react';
import type {DatasetPage} from '@/lib/data/dataset';
import {RingSeal} from '@/components/brand/RingSeal';
import {ObservationsChart} from '@/components/record/ObservationsChart';
import {Eyebrow} from '@/components/ui/Pill';
import {HelpTip} from '@/components/ui/Popover';
import {OwnerAction} from './OwnerAction';
import {Documentation, MethodsOn, RevisionTimeline, RunsByRevision} from './DatasetParts';
import {formatInteger, shortAddress} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {cn} from '@/lib/cn';

/** The dataset page, or (diff) one pinned revision compared with the one before it. */
export function DatasetView({d, selected, diff = false}: {d: DatasetPage; selected: number; diff?: boolean}) {
  const {chain, dataset} = d;
  const r = d.revisions.find(x => x.version === selected) ?? d.revisions[d.revisions.length - 1];
  const prev = d.revisions.find(x => x.version === selected - 1) ?? null;
  const net = networkFor(chain);
  const base = `/d/${chain}/${dataset.id}`;
  return (
    <div className="container-lg pt-10 sm:pt-14 pb-24">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-3 flex flex-wrap gap-1.5">
        <Link href="/atlas" className="hover:text-ink">Atlas</Link><span aria-hidden="true">/</span>
        {diff ? <><Link href={base} className="hover:text-ink">{dataset.id}</Link><span aria-hidden="true">/</span><span aria-current="page" className="text-ink">v{selected}</span></>
          : <span aria-current="page" className="text-ink">{dataset.id}</span>}
      </nav>
      <div className="mt-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="flex flex-col gap-4 max-w-[860px]">
          <Eyebrow>{diff ? `Pinned revision · v${selected} of ${dataset.latest}` : `Dataset · ${d.realm}`}</Eyebrow>
          <h1 className="display text-[44px] sm:text-[60px] lg:text-[72px] break-words">
            <span className="font-mono text-[.72em] tracking-[-0.04em]">{dataset.id}</span>{diff ? <> <em className="font-normal text-ink-2">v{selected}.</em></> : ','}{' '}
            {!diff && <em className="font-normal text-ink-2">{dataset.latest} revision{dataset.latest === 1 ? '' : 's'}, none overwritten.</em>}
          </h1>
          <p className="text-[15px] text-ink-2">Owned by <Link href={`/u/${dataset.owner}`} className="link font-mono" title={dataset.owner}>{shortAddress(dataset.owner)}</Link> on {net.name}. Only the owner can append a revision; nobody can change one.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <OwnerAction owner={dataset.owner} href={`/contribute?action=revise&dataset=${encodeURIComponent(dataset.id)}`}>Revise · publish v{dataset.latest + 1}</OwnerAction>
          {d.gnoweb && <a href={d.gnoweb} target="_blank" rel="noopener noreferrer" className="h-11 px-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent">Open in Gnoweb <ExternalLink size={14} aria-hidden="true" /></a>}
        </div>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
        <div className="flex flex-col items-center gap-4 lg:sticky lg:top-24">
          <RingSeal datasetId={dataset.id} revisions={d.series} pinned={selected} size={420} tone="page" draw className="w-full max-w-[420px] h-auto" title={`Seal of ${dataset.id}, v${selected} pinned`} />
          <p className="text-[13px] text-ink-3 text-center max-w-[380px]">One ring per revision, drawn from its values. The accent ring is v{selected}. <HelpTip term="Revision">An immutable version of a dataset. Corrections append a new revision; older ones stay readable forever.</HelpTip></p>
        </div>
        <section aria-labelledby="revisions" className="flex flex-col gap-4">
          <h2 id="revisions" className="serif text-[28px] font-medium tracking-[-0.02em]">Revisions</h2>
          <RevisionTimeline chain={chain} id={dataset.id} revisions={d.revisions} selected={selected} hrefFor={v => diff ? `${base}/v/${v}` : `${base}?v=${v}`} />
          {d.revisions.length < dataset.latest && <p className="text-[12.5px] text-ink-3">Showing the latest {d.revisions.length} of {dataset.latest} revisions; older ones open at {base}/v/N.</p>}
        </section>
      </div>

      <div className="mt-16 grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="obs" className="flex flex-col gap-4">
          <h2 id="obs" className="eyebrow text-ink-3">Observations · v{r.version}{prev ? ` against v${prev.version}` : ''}</h2>
          <ObservationsChart values={r.values} compare={prev?.values ?? null} label={`v${r.version}`} compareLabel={prev ? `v${prev.version}, the previous revision` : undefined} unit={r.unit} />
          {!diff && <Link href={`${base}/v/${r.version}`} className="text-[14px] font-semibold text-accent self-start min-h-11 inline-flex items-center">Open v{r.version} with its diff</Link>}
        </section>
        <section aria-labelledby="doc" className="flex flex-col gap-4">
          <h2 id="doc" className="eyebrow text-ink-3">Documentation · v{r.version}</h2>
          <Documentation r={r} chain={chain} id={dataset.id} />
        </section>
      </div>

      {diff && (
        <section aria-labelledby="diff" className="mt-14 flex flex-col gap-4">
          <h2 id="diff" className="serif text-[28px] font-medium tracking-[-0.02em]">{prev ? `What changed from v${prev.version}` : 'The first revision'}</h2>
          {prev ? <DiffTable prev={prev.values} next={r.values} a={prev.version} b={r.version} /> : <p className="text-[15px] text-ink-2">v1 has nothing before it. Every later revision is compared with the one before.</p>}
        </section>
      )}

      <section aria-labelledby="methods" className="mt-16 flex flex-col gap-4">
        <h2 id="methods" className="serif text-[28px] font-medium tracking-[-0.02em]">Methods that read {dataset.id}</h2>
        <MethodsOn chain={chain} models={d.models} computeMethods={d.computeMethods} />
      </section>
      <section aria-labelledby="runs" className="mt-14 flex flex-col gap-4">
        <h2 id="runs" className="serif text-[28px] font-medium tracking-[-0.02em]">Runs, by the revision they read</h2>
        <RunsByRevision runs={d.runs} latest={dataset.latest} />
      </section>
      <p className="mt-12 text-[12.5px] text-ink-3">Read from {net.name} at block {d.height.toLocaleString('en-US')}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}. Blocks come from the evidence index{d.indexed ? '' : ', which is off on this server'}.</p>
    </div>
  );
}

function DiffTable({prev, next, a, b}: {prev: number[]; next: number[]; a: number; b: number}) {
  const n = Math.max(prev.length, next.length);
  const changed = Array.from({length: n}, (_, i) => prev[i] !== next[i]).filter(Boolean).length;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] text-ink-2">{changed === 0 ? 'The values are identical; only the documentation may differ.' : `${changed} of ${n} position${n === 1 ? '' : 's'} changed.`}{prev.length !== next.length ? ` The count went from ${prev.length} to ${next.length}.` : ''}</p>
      <div className="relative rounded-[22px] border border-line overflow-x-auto scrollbox max-w-[640px]">
        <table className="w-full text-[14px]">
          <caption className="sr-only">Values of v{a} and v{b} by position, with the change.</caption>
          <thead className="bg-surface text-left text-[12.5px] text-ink-2"><tr className="border-b border-line">
            <th scope="col" className="px-4 h-11">Position</th><th scope="col" className="px-4 text-right">v{a}</th><th scope="col" className="px-4 text-right">v{b}</th><th scope="col" className="px-4 text-right">Change</th></tr></thead>
          <tbody>
            {Array.from({length: n}, (_, i) => {
              const x = prev[i], y = next[i];
              const delta = x != null && y != null ? y - x : null;
              return (
                <tr key={i} className={cn('border-b border-line last:border-0', x !== y && 'bg-accent-soft/60')}>
                  <td className="px-4 py-2 font-mono text-[13px] text-ink-3">{i + 1}</td>
                  <td className="px-4 py-2 text-right tabular font-mono">{x == null ? '—' : formatInteger(x)}</td>
                  <td className="px-4 py-2 text-right tabular font-mono">{y == null ? '—' : formatInteger(y)}</td>
                  <td className={cn('px-4 py-2 text-right tabular font-mono', delta ? 'text-accent font-semibold' : 'text-ink-3')}>
                    {delta == null ? (x == null ? 'added' : 'removed') : delta === 0 ? '±0' : `${delta > 0 ? '+' : '−'}${formatInteger(Math.abs(delta))}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
