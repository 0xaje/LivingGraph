import type {Metadata} from 'next';
import Link from 'next/link';
import {loadLibrary, libraryRevisions, recordRows, type RecordRow} from '@/lib/data/library';
import {ResultRecord} from '@/components/record/ResultRecord';
import {FilterForm, SelectField} from '@/components/library/FilterForm';
import {EmptyState, ErrorState} from '@/components/ui/States';
import {Eyebrow} from '@/components/ui/Pill';
import {buttonClass} from '@/components/ui/Button';
import {shortAddress, plural} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {cn} from '@/lib/cn';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Records',
  description: 'Every recorded result on this chain, filterable by dataset, method, author, revision and replay status.',
};

type Search = Promise<Record<string, string | string[] | undefined>>;
const PER_PAGE = 12;

function one(v: string | string[] | undefined) { return typeof v === 'string' ? v : ''; }

export default async function RecordsPage({searchParams}: {searchParams: Search}) {
  const sp = await searchParams;
  const f = {kind: one(sp.kind), dataset: one(sp.dataset), method: one(sp.method), author: one(sp.author), v: one(sp.v), replay: one(sp.replay)};
  const page = Math.max(1, Math.min(50, Number(one(sp.page)) || 1));
  const lib = await loadLibrary();
  if (!lib) {
    return (
      <div className="container-lg section">
        <ErrorState title="Records are unavailable right now" reason="The LivingGraph read service could not be reached, so no records were read."
          next="Nothing is wrong with the records themselves. Check the network status, then try again." retryHref="/records" />
      </div>
    );
  }
  const [all, revisions] = [recordRows(lib), await libraryRevisions(lib)];
  const rows = all.filter(r =>
    (!f.kind || (f.kind === 'composed' ? r.kind === 'compute-run' : f.kind === 'classic' ? r.kind === 'run' : f.kind === 'forks' ? r.isFork : true)) &&
    (!f.dataset || r.dataset === f.dataset) && (!f.method || r.method === f.method) && (!f.author || r.runner === f.author) &&
    (!f.v || String(r.version) === f.v) && (!f.replay || r.replay === f.replay));
  const shown = rows.slice(0, page * PER_PAGE);
  const net = networkFor(lib.chain);
  const query = (patch: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({...f, ...patch}).filter(([, v]) => v));
    return `/records${p.size ? '?' + p : ''}`;
  };
  const authors = [...new Set(all.map(r => r.runner))];
  const methods = [...new Set(all.map(r => r.method))];
  const versions = [...new Set(all.map(r => r.version))].sort((a, b) => a - b);
  const active = Object.values(f).some(Boolean);
  const kinds = [
    {value: '', label: 'All records', count: all.length},
    {value: 'classic', label: 'Classic', count: all.filter(r => r.kind === 'run').length},
    {value: 'composed', label: 'Composed', count: all.filter(r => r.kind === 'compute-run').length},
    {value: 'forks', label: 'Forks only', count: all.filter(r => r.isFork).length},
  ];

  return (
    <div className="container-lg pt-12 sm:pt-16 pb-24">
      <div className="flex flex-col gap-4 max-w-[820px]">
        <Eyebrow rule>Records library · {net.name}</Eyebrow>
        <h1 className="display text-[44px] sm:text-[60px] lg:text-[72px]">Every number, <em className="font-normal text-ink-2">with its receipt.</em></h1>
        <p className="text-[17px] text-ink-2 leading-relaxed max-w-[620px]">
          Each card is a recorded run: the exact revision it read, the method that computed it and the account that recorded it.
          A green check means the realm replayed it in the last minute and got the same number.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-5">
        <div role="group" aria-label="Record kind" className="flex flex-wrap gap-2">
          {kinds.map(k => {
            const on = f.kind === k.value;
            return (
              <Link key={k.label} href={query({kind: k.value, page: ''})} aria-current={on ? 'true' : undefined} scroll={false}
                className={cn('h-10 px-4 rounded-full border text-[14px] font-semibold inline-flex items-center gap-2 transition-colors',
                  on ? 'bg-ink text-bg border-ink' : 'border-line-strong text-ink-2 hover:text-ink hover:border-ink-3')}>
                {k.label}<span className={cn('font-mono text-[12px]', on ? 'text-bg/70' : 'text-ink-3')}>{k.count}</span>
              </Link>
            );
          })}
        </div>
        <FilterForm key={JSON.stringify(f)} action="/records" label="Filter records">
          {f.kind && <input type="hidden" name="kind" value={f.kind} />}
          <SelectField name="dataset" label="Dataset" value={f.dataset} options={[{value: '', label: 'Any dataset'}, ...lib.datasets.map(d => ({value: d.id, label: d.id}))]} />
          <SelectField name="method" label="Method" value={f.method} options={[{value: '', label: 'Any method'}, ...methods.map(m => ({value: m, label: m}))]} />
          <SelectField name="author" label="Recorded by" value={f.author} options={[{value: '', label: 'Anyone'}, ...authors.map(a => ({value: a, label: shortAddress(a)}))]} />
          <SelectField name="v" label="Revision" value={f.v} options={[{value: '', label: 'Any revision'}, ...versions.map(v => ({value: String(v), label: `v${v}`}))]} />
          <SelectField name="replay" label="Replay" value={f.replay} options={[{value: '', label: 'Any status'}, {value: 'match', label: 'Replayed · match'}, {value: 'mismatch', label: 'Replay differs'}, {value: 'unchecked', label: 'Not checked yet'}]} />
          {active && <Link href="/records" className="h-11 px-3 inline-flex items-center text-[14px] font-semibold text-accent">Clear filters</Link>}
        </FilterForm>
        <p className="text-[13px] text-ink-3" role="status">{rows.length === all.length ? plural(all.length, 'record') : `${plural(rows.length, 'record')} of ${all.length}`} · read at block {lib.height.toLocaleString('en-US')}</p>
      </div>

      {all.length === 0 ? (
        <EmptyState className="mt-8" title={`No runs on ${net.name} yet`} body="A run is recorded when someone applies a method to a pinned revision. The first one becomes record № 0001."
          action={{href: '/contribute?action=record', label: 'Record a run'}} secondary={{href: '/atlas', label: 'Open the atlas'}} />
      ) : rows.length === 0 ? (
        <EmptyState className="mt-8" title="No records match these filters" body="Loosen a filter, or look the object up directly in the atlas." action={{href: '/records', label: 'Clear filters'}} />
      ) : (
        <>
          <ul className="mt-8 grid gap-x-5 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
            {shown.map(r => <li key={`${r.kind}-${r.id}`}><RecordCard row={r} revisions={revisions.get(r.dataset) ?? []} /></li>)}
          </ul>
          {shown.length < rows.length && (
            <div className="mt-10 flex justify-center">
              <Link href={query({page: String(page + 1)})} scroll={false} className={buttonClass('secondary', 'lg')}>Show {Math.min(PER_PAGE, rows.length - shown.length)} more</Link>
            </div>
          )}
        </>
      )}
      <p className="mt-12 text-[12.5px] text-ink-3 max-w-[720px] leading-relaxed">
        Read through the realms’ paged collections, 20 objects a page, up to {5 * 20} of each kind per view{lib.truncated ? '; this chain has more, so older objects are reachable by their record URL' : ''}.
        Replay checks cover the 20 latest classic runs; composed runs replay on their own record page. Blocks come from the evidence index{lib.indexed ? '' : ', which is off on this server'}.
      </p>
    </div>
  );
}

function RecordCard({row, revisions}: {row: RecordRow; revisions: number[][]}) {
  return (
    <ResultRecord variant="card" stamp={false} href={row.kind === 'run' ? `/r/${row.chain}/${row.id}` : `/cr/${row.chain}/${row.id}`}
      state={row.replay === 'match' ? 'match' : row.replay === 'mismatch' ? 'mismatch' : 'recorded'}
      data={{kind: row.kind, id: row.id, chain: row.chain, dataset: row.dataset, method: row.method, methodLabel: row.methodLabel, milli: row.milli,
        formula: row.formula, pinned: row.version, revisions, runner: row.runner, block: row.block, isFork: row.isFork}} />
  );
}
