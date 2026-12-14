import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {loadComposedRecord} from '@/lib/data/record';
import {ReplayPanel} from '@/components/record/ReplayPanel';
import {Provenance, type ProvenanceStep} from '@/components/record/Provenance';
import {ProgramView} from '@/components/record/ProgramView';
import {DriftNote} from '@/components/record/DriftNote';
import {Unavailable, WrongChain} from '@/components/record/RecordStates';
import {Eyebrow} from '@/components/ui/Pill';
import {HelpTip} from '@/components/ui/Popover';
import {formatMilli, formatValues, shortAddress, unitLabel} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {recordDoesNotSay} from '@/lib/copy';
import {publicURL} from '@/lib/site';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{chain: string; runId: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {chain, runId} = await params;
  const loaded = /^[1-9]\d{0,15}$/.test(runId) ? await loadComposedRecord(chain, Number(runId)) : null;
  if (loaded?.status !== 'ok') return {title: `Composed run ${runId}`};
  return {title: `Composed run ${runId}: ${loaded.data.method.id} = ${formatMilli(loaded.data.run.milli)}`};
}

export default async function ComposedRunPage({params}: Props) {
  const {chain, runId} = await params;
  if (!/^[1-9]\d{0,15}$/.test(runId)) notFound();
  const loaded = await loadComposedRecord(chain, Number(runId));
  if (loaded.status === 'not-found') notFound();
  if (loaded.status === 'wrong-chain') return <WrongChain requested={chain} configured={loaded.configured} path={`/cr/${chain}/${runId}`} />;
  if (loaded.status === 'unavailable') return <Unavailable what={`composed run ${runId}`} error={loaded.error} retry={`/cr/${chain}/${runId}`} />;
  const d = loaded.data;
  const net = networkFor(chain);
  const steps: ProvenanceStep[] = [
    ...[...d.inputs.entries()].map(([key, input]) => {
      const [id, v] = key.split('/');
      return {kind: 'input' as const, label: 'Pinned input', title: <span className="font-mono">{id} v{v}</span>, href: `/d/${chain}/${id}/v/${v}`, digest: input.sha256,
        detail: <>{formatValues(input.values)}{input.unit ? ` ${input.unit}` : ' · unit not documented'}{input.license ? ` · ${input.license}` : ''}</>};
    }),
    ...d.methods.map((m, i) => ({kind: 'method' as const, fork: Boolean(m.parent), label: i === 0 ? (m.parent ? 'Composed method · fork' : 'Composed method') : 'Dependency',
      title: <span className="font-mono">{m.id}</span>, href: `/c/${chain}/${m.id}`,
      detail: <><span className="font-mono">{m.program}</span> · reads {m.dataset} v{m.version} · {m.steps} step{m.steps === 1 ? '' : 's'}, depth {m.depth} · by <span className="font-mono" title={m.owner}>{shortAddress(m.owner)}</span>{m.parent ? <> · forked from <span className="font-mono">{m.parent}</span></> : ''}</>})),
    ...d.operators.map(o => ({kind: 'method' as const, label: 'Operator · written in Gno', title: <span className="font-mono">x:{o.name}</span>,
      detail: <>Registered by the realm <span className="font-mono break-all">{o.realm}</span>{o.ratio ? ' · returns a dimensionless ratio' : ' · keeps the input unit'}. Its code is on chain; the proof file records its SHA-256.</>})),
    {kind: 'run', label: 'Run', title: <>Composed run {d.run.id}</>, href: d.event ? `/tx/${chain}/${d.event.hash}` : undefined,
      detail: <>{d.event ? <>Recorded at block {d.event.height} by </> : <>Recorded by </>}<span className="font-mono" title={d.run.runner}>{shortAddress(d.run.runner)}</span>
        {d.run.realm ? <> through the realm <span className="font-mono break-all">{d.run.realm}</span></> : ''}{d.event ? '' : ' · block not yet in the evidence index'}</>},
  ];
  return (
    <div className="container-lg pt-10 sm:pt-14 pb-24 md:pb-0">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-3 flex flex-wrap gap-1.5">
        <Link href="/records?kind=composed" className="hover:text-ink">Records</Link><span aria-hidden="true">/</span>
        <Link href={`/c/${chain}/${d.method.id}`} className="hover:text-ink">{d.method.id}</Link><span aria-hidden="true">/</span>
        <span aria-current="page" className="text-ink">Composed run {d.run.id}</span>
      </nav>
      <div className="mt-6 flex flex-col gap-4 max-w-[900px]">
        <Eyebrow>Composed record · {d.method.protocol ?? 'bounded-stack/1'} · run {d.run.id}<HelpTip term="Composed method">A small, bounded program over a pinned revision that can call other published methods and operators written in Gno. Gno replays it exactly; your browser can too, unless it calls an operator.</HelpTip></Eyebrow>
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[64px]">{d.method.id}, <em className="font-normal text-ink-2">built from {d.methods.length > 1 ? `${d.methods.length - 1} published method${d.methods.length > 2 ? 's' : ''}` : 'one pinned revision'}.</em></h1>
      </div>
      <div className="mt-10 grid gap-12 lg:grid-cols-2 items-start">
        <ReplayPanel record={d.record} proofAvailable={Boolean(d.event)} origin={publicURL()}
          calc={{type: 'composed', root: d.method.id, methods: d.methods.map(m => ({id: m.id, dataset: m.dataset, version: m.version, program: m.program, unit: m.unit})),
            inputs: [...d.inputs.entries()].map(([k, v]) => [k, {values: v.values, unit: v.unit}])}} />
        <div className="flex flex-col gap-10">
          <section aria-labelledby="program" className="flex flex-col gap-4">
            <h2 id="program" className="serif text-[28px] font-medium tracking-[-0.02em]">The program</h2>
            <ProgramView method={d.method} methods={d.methods} chain={chain} operators={d.operators} />
            <p className="text-[13px] text-ink-3">Output unit: {unitLabel(d.method.unit) ?? 'undocumented'}. Units are checked by the realm: addition and subtraction need equal units; multiplication needs a dimensionless operand.</p>
          </section>
          {d.drift && d.drift.latest > d.drift.version && (
            <section aria-labelledby="since" className="rounded-[22px] border border-line bg-surface p-6 flex flex-col gap-3">
              <h2 id="since" className="eyebrow text-accent">Since this run</h2>
              <DriftNote milli={d.run.milli} version={d.drift.version} latest={d.drift.latest} current={d.drift.current} subject={d.method.id} />
              <p className="text-[13px] text-ink-3">Computed live by the compute realm on {d.method.dataset} v{d.drift.latest}, without recording a run. Dependencies stay on their own pinned revisions.</p>
            </section>
          )}
          <section aria-labelledby="where" className="flex flex-col gap-3">
            <h2 id="where" className="serif text-[28px] font-medium tracking-[-0.02em]">Where this number came from</h2>
            <Provenance steps={steps} />
          </section>
        </div>
      </div>
      <section className="mt-16 rounded-[22px] border border-line p-6 flex flex-col gap-3 max-w-[880px]">
        <h2 className="font-semibold text-[16px]">What this record does not say</h2>
        <p className="text-[15px] leading-relaxed text-ink-2">{recordDoesNotSay} A composed method also does not prove that its dependencies were the right ones to combine.</p>
        <p className="text-[12.5px] text-ink-3">Read from {net.name} at block {d.height.toLocaleString('en-US')}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}.</p>
      </section>
    </div>
  );
}
