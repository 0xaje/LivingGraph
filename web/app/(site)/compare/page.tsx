import type {Metadata} from 'next';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {loadCompare, refOf} from '@/lib/data/compare';
import type {RecordRow} from '@/lib/data/library';
import {verdict, oneVariablePairs} from '@/lib/verdict';
import {ResultRecord} from '@/components/record/ResultRecord';
import {ObservationsChart} from '@/components/record/ObservationsChart';
import {FilterForm, SelectField} from '@/components/library/FilterForm';
import {Eyebrow, Pill} from '@/components/ui/Pill';
import {EmptyState, ErrorState} from '@/components/ui/States';
import {buttonClass} from '@/components/ui/Button';
import {formatMilli} from '@/lib/format';
import {cn} from '@/lib/cn';

export const dynamic = 'force-dynamic';
type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => typeof v === 'string' ? v : undefined;

export async function generateMetadata({searchParams}: {searchParams: Search}): Promise<Metadata> {
  const sp = await searchParams;
  const a = one(sp.a), b = one(sp.b);
  return {title: a && b ? `Compare ${a} and ${b}` : 'Compare runs', description: 'Two recorded runs side by side, with what differs between them: the revision, the method, or both.'};
}

const label = (r: RecordRow) => `${r.kind === 'run' ? 'Run' : 'Composed run'} ${r.id} · ${r.method} v${r.version} · ${formatMilli(r.milli)}`;

export default async function ComparePage({searchParams}: {searchParams: Search}) {
  const sp = await searchParams;
  const data = await loadCompare(one(sp.a), one(sp.b));
  if (!data) {
    return <div className="container-lg section"><ErrorState title="Runs could not be read" reason="The LivingGraph read service did not answer." retryHref="/compare" /></div>;
  }
  const {a, b, rows, revisions, chain} = data;
  const v = a && b ? verdict(a, b) : null;
  const pairs = a && b && v?.cause === 'both' ? oneVariablePairs(a, b, rows) : null;
  const options = rows.map(r => ({value: refOf(r), label: label(r)}));
  const valuesOf = (r: RecordRow) => revisions.get(r.dataset)?.[r.version - 1] ?? [];

  return (
    <div className="container-lg pt-12 sm:pt-16 pb-24">
      <div className="flex flex-col gap-4 max-w-[860px]">
        <Eyebrow rule>Compare</Eyebrow>
        <h1 className="display text-[44px] sm:text-[60px] lg:text-[68px]">Two numbers. <em className="font-normal text-ink-2">One honest reason they differ.</em></h1>
      </div>

      <div className="mt-8">
        <FilterForm key={`${data.aRef}-${data.bRef}`} action="/compare" label="Choose two runs">
          <SelectField name="a" label="Left" value={a ? refOf(a) : ''} options={[{value: '', label: 'Choose a run'}, ...options]} />
          <SelectField name="b" label="Right" value={b ? refOf(b) : ''} options={[{value: '', label: 'Choose a run'}, ...options]} />
        </FilterForm>
      </div>

      {rows.length < 2 ? (
        <EmptyState className="mt-10" title="Nothing to compare yet" body="Comparing needs two recorded runs on this chain." action={{href: '/contribute?action=record', label: 'Record a run'}} />
      ) : !a || !b ? (
        <EmptyState className="mt-10" title={data.aRef || data.bRef ? 'One of these runs is not loaded' : 'Choose two runs'}
          body={data.aRef || data.bRef ? `The run “${!a ? data.aRef : data.bRef}” is not among the loaded records on ${chain}. Check the ID, or pick from the list above.` : 'Pick a run for each side. The verdict says whether the difference comes from the revision, the method, or both.'} />
      ) : (
        <>
          <section aria-labelledby="verdict" className={cn('mt-10 rounded-[24px] border p-6 sm:p-8 flex flex-col gap-3',
            v!.cause === 'both' || v!.cause === 'dataset' ? 'border-warning/40 bg-warning-soft' : 'border-accent/30 bg-accent-soft')}>
            <h2 id="verdict" className="eyebrow text-ink-2 flex items-center gap-2">Verdict
              <Pill tone={v!.cause === 'method' ? 'fork' : v!.cause === 'revision' ? 'accent' : v!.cause === 'identical' ? 'verified' : 'warning'}>
                {{method: 'Method alone', revision: 'Revision alone', both: 'Two causes', identical: 'Same inputs', dataset: 'Different datasets'}[v!.cause]}
              </Pill>
            </h2>
            <p className="serif text-[26px] sm:text-[32px] leading-[1.2] tracking-[-0.02em]">{v!.line}</p>
            {pairs && (
              <div className="flex flex-wrap gap-2 mt-2">
                {pairs.revision && <Link href={`/compare?a=${refOf(a)}&b=${refOf(pairs.revision)}`} className={buttonClass('secondary', 'md')}>Only the revision: {a.kind === 'run' ? 'run' : 'composed'} {a.id} vs {pairs.revision.id}<ArrowRight size={16} aria-hidden="true" /></Link>}
                {pairs.method && <Link href={`/compare?a=${refOf(a)}&b=${refOf(pairs.method)}`} className={buttonClass('secondary', 'md')}>Only the method: {a.id} vs {pairs.method.id}<ArrowRight size={16} aria-hidden="true" /></Link>}
                {!pairs.revision && !pairs.method && <p className="text-[14.5px] text-ink-2">No recorded run changes just one of the two yet. <Link href="/contribute?action=record" className="link text-accent">Record one</Link> to separate the causes.</p>}
                {(!pairs.revision || !pairs.method) && (pairs.revision || pairs.method) && <Link href="/contribute?action=record" className={buttonClass('ghost', 'md')}>Record the missing run</Link>}
              </div>
            )}
          </section>

          <div className="mt-10 grid gap-x-8 gap-y-12 lg:grid-cols-2">
            {[a, b].map((r, i) => (
              <div key={i} className="flex flex-col gap-6 min-w-0">
                <span className="eyebrow text-ink-3">{i === 0 ? 'Left' : 'Right'}</span>
                <ResultRecord variant="card" stamp={false} href={r.kind === 'run' ? `/r/${chain}/${r.id}` : `/cr/${chain}/${r.id}`}
                  state={r.replay === 'match' ? 'match' : r.replay === 'mismatch' ? 'mismatch' : 'recorded'}
                  data={{kind: r.kind, id: r.id, chain, dataset: r.dataset, method: r.method, methodLabel: r.methodLabel, milli: r.milli, formula: r.formula,
                    pinned: r.version, revisions: revisions.get(r.dataset) ?? [], runner: r.runner, block: r.block, isFork: r.isFork}} />
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[14px]">
                  <dt className="text-ink-3">Revision</dt><dd className={cn('font-mono', a.version !== b.version && 'text-accent font-semibold')}>{r.dataset} v{r.version}{a.version !== b.version ? ' · differs' : ''}</dd>
                  <dt className="text-ink-3">Method</dt><dd className={cn('font-mono', a.method !== b.method && 'text-fork font-semibold')}>{r.method}{a.method !== b.method ? ' · differs' : ''}</dd>
                  <dt className="text-ink-3">Formula</dt><dd>{r.formula}</dd>
                </dl>
                <ObservationsChart values={valuesOf(r)} label={`${r.dataset} v${r.version}`} compare={a.version !== b.version ? valuesOf(i === 0 ? b : a) : null}
                  compareLabel={`${r.dataset} v${(i === 0 ? b : a).version}`} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
