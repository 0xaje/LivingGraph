import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowRight, ExternalLink, GitCompareArrows} from 'lucide-react';
import {loadClassicRecord} from '@/lib/data/record';
import {ReplayPanel} from '@/components/record/ReplayPanel';
import {Provenance} from '@/components/record/Provenance';
import {ObservationsChart} from '@/components/record/ObservationsChart';
import {DriftNote} from '@/components/record/DriftNote';
import {Unavailable, WrongChain} from '@/components/record/RecordStates';
import {buttonClass} from '@/components/ui/Button';
import {Eyebrow} from '@/components/ui/Pill';
import {HelpTip} from '@/components/ui/Popover';
import {formatDelta, formatMilli, formatValues, shortAddress, shortHash} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {recordDoesNotSay} from '@/lib/copy';
import {publicURL} from '@/lib/site';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{chain: string; runId: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {chain, runId} = await params;
  const id = Number(runId);
  if (!Number.isSafeInteger(id) || id < 1) return {title: 'Record not found'};
  const loaded = await loadClassicRecord(chain, id);
  if (loaded.status !== 'ok') return {title: `Run ${runId}`};
  const {run, model, dataset} = loaded.data;
  return {
    title: `Run ${run.id}: ${model.algorithm} of ${dataset.id} = ${formatMilli(run.milli)}`,
    description: `${model.id} on ${dataset.id} v${run.version} recorded ${formatMilli(run.milli)} on ${networkFor(chain).name}. Replay it in Gno.`,
  };
}

export default async function RunPage({params}: Props) {
  const {chain, runId} = await params;
  const id = Number(runId);
  if (!/^[1-9]\d{0,15}$/.test(runId) || !Number.isSafeInteger(id)) notFound();
  const loaded = await loadClassicRecord(chain, id);
  if (loaded.status === 'not-found') notFound();
  if (loaded.status === 'wrong-chain') return <WrongChain requested={chain} configured={loaded.configured} path={`/r/${chain}/${runId}`} />;
  if (loaded.status === 'unavailable') return <Unavailable what={`run ${runId}`} error={loaded.error} retry={`/r/${chain}/${runId}`} />;
  const d = loaded.data;
  const net = networkFor(chain);
  const values = d.revisions[d.run.version - 1] ?? [];
  const latestValues = d.latest?.values ?? null;
  const phrase = d.run.version === 1 ? 'as first recorded.' : d.run.version === d.dataset.latest ? 'on the latest revision.' : `pinned to v${d.run.version}.`;
  const doc = d.pinned;

  return (
    <div className="container-lg pt-10 sm:pt-14 pb-24 md:pb-0">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-3 flex flex-wrap gap-1.5">
        <Link href="/records" className="hover:text-ink">Records</Link><span aria-hidden="true">/</span>
        <Link href={`/d/${chain}/${d.dataset.id}`} className="hover:text-ink">{d.dataset.id}</Link><span aria-hidden="true">/</span>
        <Link href={`/m/${chain}/${d.model.id}`} className="hover:text-ink">{d.model.id}</Link><span aria-hidden="true">/</span>
        <span aria-current="page" className="text-ink">Run {d.run.id}</span>
      </nav>
      <div className="mt-6 flex flex-col gap-4 max-w-[900px]">
        <Eyebrow>Result record · {d.realm} · run {d.run.id}</Eyebrow>
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[64px]">The {d.model.algorithm} of {d.dataset.id}, <em className="font-normal text-ink-2">{phrase}</em></h1>
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
        <ReplayPanel record={d.record} calc={{type: 'classic', algorithm: d.model.algorithm, values}} proofAvailable={Boolean(d.event)} origin={publicURL()} />

        <div className="flex flex-col gap-10">
          <section aria-labelledby="where" className="flex flex-col gap-3">
            <h2 id="where" className="serif text-[28px] font-medium tracking-[-0.02em]">Where this number came from</h2>
            <p className="text-[14.5px] text-ink-2">Each line links to its own record. Nothing here can be edited after the fact.</p>
            <Provenance steps={[
              {kind: 'dataset', label: 'Dataset', title: <span className="font-mono">{d.dataset.id}</span>, href: `/d/${chain}/${d.dataset.id}`,
                detail: <>Owned by <Link href={`/u/${d.dataset.owner}`} className="link font-mono" title={d.dataset.owner}>{shortAddress(d.dataset.owner)}</Link> · {d.dataset.latest} revision{d.dataset.latest === 1 ? '' : 's'}</>},
              {kind: 'revision', label: <>Pinned revision <HelpTip term="Revision">An immutable version of a dataset. Corrections append a new revision; older ones stay readable forever.</HelpTip></>, title: <>v{d.run.version} of {d.dataset.latest}</>,
                href: `/d/${chain}/${d.dataset.id}/v/${d.run.version}`, digest: doc?.sha256,
                detail: <>{formatValues(values)}{doc?.unit ? ` ${doc.unit}` : ''}{d.revisionEvent ? ` · published at block ${d.revisionEvent.height}` : ''}
                  {doc?.source ? <> · source <a href={doc.source.startsWith('https://') ? doc.source : undefined} className="link font-mono break-all" rel="noopener noreferrer nofollow">{doc.source}</a></> : ' · source not documented'}
                  {doc?.license ? ` · ${doc.license}` : ''}</>},
              {kind: 'method', label: d.model.parent ? 'Method · fork' : 'Method', title: <span className="font-mono">{d.model.id}</span>, href: `/m/${chain}/${d.model.id}`, fork: Boolean(d.model.parent),
                detail: <>Algorithm {d.model.algorithm} · by <Link href={`/u/${d.model.owner}`} className="link font-mono" title={d.model.owner}>{shortAddress(d.model.owner)}</Link> · {d.model.parent ? <>forked from <Link href={`/m/${chain}/${d.model.parent}`} className="link font-mono">{d.model.parent}</Link></> : 'no parent'}{d.modelEvent ? ` · block ${d.modelEvent.height}` : ''}</>},
              {kind: 'run', label: 'Run', title: <>Run {d.run.id}</>, href: d.event ? `/tx/${chain}/${d.event.hash}` : undefined,
                detail: d.event ? <>Recorded at block {d.event.height} · tx <span className="font-mono">{shortHash(d.event.hash, 4, 4)}</span> · by <span className="font-mono" title={d.run.runner}>{shortAddress(d.run.runner)}</span></> :
                  <>Recorded by <span className="font-mono" title={d.run.runner}>{shortAddress(d.run.runner)}</span> · block not yet in the evidence index</>},
            ]} />
          </section>

          <section aria-labelledby="obs" className="flex flex-col gap-4">
            <h2 id="obs" className="eyebrow text-ink-3">Observations read · v{d.run.version} · {values.length} value{values.length === 1 ? '' : 's'}</h2>
            <ObservationsChart values={values} compare={latestValues} label={`v${d.run.version}, the values this run read`} compareLabel={`v${d.dataset.latest}, the latest revision`} unit={doc?.unit} />
          </section>

          {(d.since.laterRevisions > 0 || d.since.forksOnLater.length > 0) && (
            <section aria-labelledby="since" className="rounded-[22px] border border-line bg-surface p-6 flex flex-col gap-4">
              <h2 id="since" className="eyebrow text-accent">Since this run</h2>
              {d.drift && <DriftNote milli={d.drift.milli} version={d.drift.version} latest={d.drift.latest} current={d.drift.current} subject={d.model.id} />}
              <p className="text-[16px] leading-relaxed">
                {d.since.laterRevisions > 0 && !d.drift && <>{d.dataset.id} has {d.since.laterRevisions} newer revision{d.since.laterRevisions === 1 ? '' : 's'}. </>}
                {d.since.sameMethodNow && <>The same method on v{d.since.sameMethodNow.version} recorded <strong className="serif tabular text-lg">{formatMilli(d.since.sameMethodNow.milli)}</strong> <span className="font-mono text-[13px] text-ink-2">{formatDelta(d.since.sameMethodNow.milli - d.run.milli)}</span>. </>}
                {d.since.forksOnLater.map(f => <span key={f.run.id}>{f.model.parent ? 'A fork' : 'Another method'}, <Link href={`/m/${chain}/${f.model.id}`} className="link font-mono text-fork">{f.model.id}</Link>, recorded {formatMilli(f.run.milli)} on v{f.run.version}. </span>)}
              </p>
              <div className="flex flex-wrap gap-2">
                {d.since.sameMethodNow && <Link href={`/compare?a=${d.run.id}&b=${d.since.sameMethodNow.id}`} className={buttonClass('primary', 'md')}><GitCompareArrows size={17} aria-hidden="true" />Compare with run {d.since.sameMethodNow.id}</Link>}
                <Link href={`/atlas?focus=run-${d.run.id}`} className={buttonClass('secondary', 'md')}>Open in atlas <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="mt-16 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="raw" className="rounded-[22px] border border-line bg-surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 h-12 border-b border-line">
            <h2 id="raw" className="font-semibold text-[14px]">The raw record</h2>
            {d.gnoweb && <a href={d.gnoweb.run} target="_blank" rel="noopener noreferrer" className="text-[13px] text-accent font-semibold inline-flex items-center gap-1.5 min-h-11">Open in Gnoweb <ExternalLink size={14} aria-hidden="true" /></a>}
          </div>
          <pre tabIndex={0} aria-label="Raw realm response" className="scrollbox p-5 font-mono text-[12.5px] leading-[1.8] text-ink-2"><span className="text-ink-3">{`Render("api-v1/run/${d.run.id}/detail")`}</span>{`\nlivinggraph/runs/1\n${d.run.id}\t${d.run.model}\t${d.run.version}\t${d.run.milli}\t${d.run.runner}`}</pre>
        </section>
        <section aria-labelledby="not-say" className="rounded-[22px] border border-line p-6 flex flex-col gap-3">
          <h2 id="not-say" className="font-semibold text-[16px]">What this record does not say</h2>
          <p className="text-[15px] leading-relaxed text-ink-2">{recordDoesNotSay} <Link href="/methodology" className="link text-accent">Read the methodology</Link>.</p>
          <p className="text-[12.5px] text-ink-3 mt-auto">Read from {net.name} at block {d.height.toLocaleString('en-US')}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}. Block and transaction come from the evidence index, an exact-hash lookup, not an inclusion proof.</p>
        </section>
      </div>
    </div>
  );
}

