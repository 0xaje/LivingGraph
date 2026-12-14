'use client';
import Link from 'next/link';
import {useEffect, useMemo, useRef, useState} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {ArrowDown, ArrowUp, Search} from 'lucide-react';
import {lineage, type AtlasData, type AtlasNode, type NodeKind} from '@/lib/atlas';
import {formatMilli, shortAddress} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {Segmented} from '@/components/ui/Segmented';
import {Kbd} from '@/components/ui/Pill';
import {EmptyState} from '@/components/ui/States';
import {AtlasGraph, AtlasLegend} from './AtlasGraph';
import {Inspector} from './Inspector';
import {cn} from '@/lib/cn';

export interface AtlasQuery { view: 'graph' | 'list'; q: string; focus: string; show: string; author: string }
type SortKey = 'kind' | 'label' | 'dataset' | 'version' | 'milli' | 'owner' | 'block';

const facets: {value: string; label: string; test: (n: AtlasNode) => boolean}[] = [
  {value: 'dataset', label: 'Datasets', test: n => n.kind === 'dataset'},
  {value: 'method', label: 'Methods', test: n => n.kind === 'method'},
  {value: 'run', label: 'Runs', test: n => n.kind === 'run'},
  {value: 'forks', label: 'Forks only', test: n => n.isFork},
];

export function Atlas({data, initial}: {data: AtlasData; initial: AtlasQuery}) {
  const router = useRouter();
  const pathname = usePathname();
  const [view, setView] = useState(initial.view);
  const [q, setQ] = useState(initial.q);
  const [show, setShow] = useState<Set<string>>(new Set(initial.show ? initial.show.split(',') : []));
  const [author, setAuthor] = useState(initial.author);
  const [selected, setSelected] = useState<string | null>(data.nodes.some(n => n.key === initial.focus) ? initial.focus : null);
  const [sort, setSort] = useState<{key: SortKey; dir: 1 | -1}>({key: 'block', dir: -1});
  const search = useRef<HTMLInputElement>(null);
  const net = networkFor(data.chain);

  // Keep the URL in step so any view can be linked.
  useEffect(() => {
    const p = new URLSearchParams();
    if (view !== 'graph') p.set('view', view);
    if (q) p.set('q', q);
    if (show.size) p.set('show', [...show].join(','));
    if (author) p.set('author', author);
    if (selected) p.set('focus', selected);
    const next = `${pathname}${p.size ? '?' + p : ''}`;
    if (next !== window.location.pathname + window.location.search) router.replace(next, {scroll: false});
  }, [view, q, show, author, selected, pathname, router]);

  // "/" focuses search from anywhere on the page, unless typing elsewhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) && !t.isContentEditable) { e.preventDefault(); search.current?.focus(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const kinds = facets.filter(f => f.value !== 'forks' && show.has(f.value)).map(f => f.value as NodeKind);
    return data.nodes.filter(n =>
      (!kinds.length || kinds.includes(n.kind)) && (!show.has('forks') || n.isFork || n.kind === 'dataset') &&
      (!author || n.owner === author) &&
      (!needle || [n.label, n.id, n.sub, n.dataset, n.method ?? '', n.owner].some(s => s.toLowerCase().includes(needle))));
  }, [data.nodes, q, show, author]);

  const selectedNode = data.nodes.find(n => n.key === selected) ?? null;
  const highlight = useMemo(() => selected ? lineage(data.nodes, selected) : null, [data.nodes, selected]);
  const authors = [...new Set(data.nodes.map(n => n.owner))];
  const counts = Object.fromEntries(facets.map(f => [f.value, data.nodes.filter(f.test).length]));
  const toggle = (v: string) => setShow(s => { const n = new Set(s); if (n.has(v)) n.delete(v); else n.add(v); return n; });

  if (data.nodes.length === 0) {
    return (
      <EmptyState className="mt-10" title={`No datasets on ${net.name} yet`}
        body="The atlas fills in as datasets, methods and runs are published. The first dataset becomes the first seal."
        action={{href: '/contribute?action=publish', label: 'Publish a dataset'}} secondary={{href: '/status', label: 'Check the network'}} />
    );
  }

  const sorted = [...filtered].sort((a, b) => {
    const val = (n: AtlasNode): string | number => sort.key === 'kind' ? n.family : sort.key === 'label' ? n.label : sort.key === 'dataset' ? n.dataset
      : sort.key === 'version' ? n.version ?? -1 : sort.key === 'milli' ? n.milli ?? Number.NEGATIVE_INFINITY : sort.key === 'owner' ? n.owner : n.block ?? -1;
    const x = val(a), y = val(b);
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir;
  });
  const needle = q.trim();

  return (
    <div className="mt-10 flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Atlas view" layoutId="atlas-view" value={view} onChange={setView}
            options={[{value: 'graph', label: 'Graph'}, {value: 'list', label: 'List'}]} />
          <div className="relative">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none" aria-hidden="true" />
            <input ref={search} type="search" value={q} onChange={e => setQ(e.target.value)} aria-label="Search loaded objects" placeholder="Search IDs, methods, authors"
              className="h-11 w-[min(320px,calc(100vw-48px))] rounded-full border border-line-strong bg-surface pl-10 pr-11 text-[15px] placeholder:text-ink-3" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:block"><Kbd>/</Kbd></span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {facets.map(f => (
              <button key={f.value} type="button" aria-pressed={show.has(f.value)} onClick={() => toggle(f.value)}
                className={cn('h-10 px-3.5 rounded-full border text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors',
                  show.has(f.value) ? (f.value === 'forks' ? 'bg-fork text-white border-fork' : 'bg-ink text-bg border-ink') : 'border-line-strong text-ink-2 hover:text-ink')}>
                {f.label}<span className="font-mono text-[11.5px] opacity-70">{counts[f.value]}</span>
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="atlas-author">Author</label>
          <select id="atlas-author" value={author} onChange={e => setAuthor(e.target.value)} className="h-10 rounded-full border border-line-strong bg-surface px-3.5 text-[13.5px] font-semibold text-ink-2">
            <option value="">Any author</option>
            {authors.map(a => <option key={a} value={a}>{shortAddress(a)}</option>)}
          </select>
        </div>
      </div>

      <p role="status" className="text-[13px] text-ink-3 -mt-2">
        {filtered.length === data.nodes.length ? `${data.nodes.length} objects loaded` : `${filtered.length} of ${data.nodes.length} objects`} · block {data.height.toLocaleString('en-US')}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-line-strong p-8 flex flex-col gap-2">
          <p className="serif text-[22px]">No match in loaded objects</p>
          <p className="text-[14.5px] text-ink-2">
            The atlas searches what it has loaded. If you know an ID, open it directly:{' '}
            {/^\d+$/.test(needle)
              ? <Link className="link text-accent font-mono" href={`/r/${data.chain}/${needle}`}>/r/{data.chain}/{needle}</Link>
              : needle ? <><Link className="link text-accent font-mono" href={`/d/${data.chain}/${needle}`}>/d/{data.chain}/{needle}</Link> or <Link className="link text-accent font-mono" href={`/m/${data.chain}/${needle}`}>/m/{data.chain}/{needle}</Link></>
              : <span className="font-mono">/r/{data.chain}/1</span>}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
          <div className="min-w-0 flex flex-col gap-4">
            {view === 'graph' ? (
              <>
                <div className="rounded-[24px] border border-line bg-bg dot-grid p-4 sm:p-7 overflow-x-auto scrollbox">
                  <div className="min-w-[640px]"><AtlasGraph nodes={filtered} selected={selected} onSelect={k => setSelected(s => s === k ? null : k)} highlight={highlight} /></div>
                </div>
                <AtlasLegend />
              </>
            ) : (
              <div className="rounded-[22px] border border-line relative overflow-x-auto scrollbox">
                <table className="w-full min-w-[760px] text-[14px]">
                  <caption className="sr-only">Loaded datasets, methods and runs. Sorted by {sort.key}, {sort.dir === 1 ? 'ascending' : 'descending'}.</caption>
                  <thead className="sticky top-0 bg-surface text-left">
                    <tr className="border-b border-line">
                      {([['kind', 'Kind'], ['label', 'Object'], ['dataset', 'Dataset'], ['version', 'Rev.'], ['milli', 'Value'], ['owner', 'Author'], ['block', 'Block']] as [SortKey, string][]).map(([k, l]) => (
                        <th key={k} scope="col" aria-sort={sort.key === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
                          className={cn('px-4 h-11 font-semibold text-[12.5px] text-ink-2', ['version', 'milli', 'block'].includes(k) && 'text-right')}>
                          <button type="button" onClick={() => setSort(s => ({key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1}))} className="inline-flex items-center gap-1 min-h-11 hover:text-ink">
                            {l}{sort.key === k && (sort.dir === 1 ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" />)}
                          </button>
                        </th>
                      ))}
                      <th scope="col" className="px-4 h-11 text-right font-semibold text-[12.5px] text-ink-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map(n => (
                      <tr key={n.key} className={cn('border-b border-line last:border-0', selected === n.key && 'bg-accent-soft')}>
                        <td className="px-4 py-2.5 text-ink-3 text-[12.5px] whitespace-nowrap">{{dataset: 'Dataset', model: 'Method', 'compute-method': 'Composed', run: 'Run', 'compute-run': 'Composed run'}[n.family]}{n.isFork ? ' · fork' : ''}</td>
                        <td className="px-4 py-2.5 font-mono text-[13px]"><Link href={n.href} className="link">{n.label}</Link></td>
                        <td className="px-4 py-2.5 font-mono text-[13px]">{n.dataset}</td>
                        <td className="px-4 py-2.5 text-right tabular font-mono text-[13px]">{n.version != null ? `v${n.version}` : '—'}</td>
                        <td className="px-4 py-2.5 text-right tabular serif text-[16px]">{n.milli != null ? formatMilli(n.milli) : '—'}</td>
                        <td className="px-4 py-2.5 font-mono text-[13px]" title={n.owner}>{shortAddress(n.owner)}</td>
                        <td className="px-4 py-2.5 text-right tabular font-mono text-[13px]">{n.block ?? '—'}</td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <button type="button" onClick={() => setSelected(n.key)} className="text-[13px] font-semibold text-accent min-h-11 px-2">Inspect<span className="sr-only"> {n.label}</span></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <Inspector node={selectedNode} nodes={data.nodes} chain={data.chain} revisions={data.revisions} onClose={() => setSelected(null)}
            className={cn('lg:sticky lg:top-24', selectedNode && 'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:rounded-b-none max-lg:max-h-[78dvh] max-lg:overflow-y-auto max-lg:shadow-[var(--shadow-float)]')} />
        </div>
      )}

      <p className="text-[12.5px] text-ink-3 leading-relaxed max-w-[760px]">
        The atlas reads the realms’ paged collections, 20 objects a page, up to 100 of each kind ({data.totals.datasets} datasets, {data.totals.models} methods and {data.totals.runs} runs on this chain){data.truncated ? '; older objects open by their URL' : ''}.
        Composed methods and runs come from the compute realm. Blocks and transactions come from the evidence index{data.indexed ? '' : ', which is off on this server'}.
      </p>
    </div>
  );
}
