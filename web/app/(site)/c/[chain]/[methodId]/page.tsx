import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {GitFork} from 'lucide-react';
import {loadComposedMethodPage} from '@/lib/data/method';
import {SLUG} from '@/lib/adena/actions';
import {calculateProgram, infixProgram} from '@/lib/compute';
import {ProgramView} from '@/components/record/ProgramView';
import {Provenance} from '@/components/record/Provenance';
import {ResultRecord} from '@/components/record/ResultRecord';
import {RunsByRevision} from '@/components/library/DatasetParts';
import {Unavailable, WrongChain} from '@/components/record/RecordStates';
import {Eyebrow, Pill} from '@/components/ui/Pill';
import {HelpTip} from '@/components/ui/Popover';
import {buttonClass} from '@/components/ui/Button';
import {formatValues, shortAddress, shortHash, unitLabel} from '@/lib/format';
import {networkFor} from '@/lib/network';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{chain: string; methodId: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {chain, methodId} = await params;
  const loaded = SLUG.test(methodId) ? await loadComposedMethodPage(chain, methodId) : null;
  if (loaded?.status !== 'ok') return {title: `Composed method ${methodId}`};
  const m = loaded.data.method;
  return {title: `${m.id} · composed method`, description: `${m.id} = ${infixProgram(m.program)}, over ${m.dataset} v${m.version}. A bounded program Gno replays exactly.`};
}

export default async function ComposedMethodPage({params}: Props) {
  const {chain, methodId} = await params;
  if (!SLUG.test(methodId)) notFound();
  const loaded = await loadComposedMethodPage(chain, methodId);
  if (loaded.status === 'not-found') notFound();
  if (loaded.status === 'wrong-chain') return <WrongChain requested={chain} configured={loaded.configured} path={`/c/${chain}/${methodId}`} />;
  if (loaded.status === 'unavailable') return <Unavailable what={`composed method ${methodId}`} error={loaded.error} retry={`/c/${chain}/${methodId}`} />;
  const d = loaded.data;
  const m = d.method;
  const net = networkFor(chain);
  // What the program yields today on its pinned inputs: a preview, never presented as a record.
  let preview: number | null = null;
  try {
    preview = calculateProgram(m.id, new Map(d.methods.map(x => [x.id, x])), new Map([...d.inputs].map(([k, v]) => [k, {values: v.values, unit: v.unit}]))).milli;
  } catch { preview = null; }
  const deps = d.methods.slice(1);

  return (
    <div className="container-lg pt-10 sm:pt-14 pb-24">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-3 flex flex-wrap gap-1.5">
        <Link href="/atlas" className="hover:text-ink">Atlas</Link><span aria-hidden="true">/</span>
        <Link href={`/d/${chain}/${m.dataset}`} className="hover:text-ink">{m.dataset}</Link><span aria-hidden="true">/</span>
        <span aria-current="page" className="text-ink">{m.id}</span>
      </nav>
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-start">
        <div className="flex flex-col gap-5">
          <Eyebrow>Composed method · {m.protocol}<HelpTip term="Composed method">A small, bounded program over a pinned revision that can call other published methods. Gno replays it exactly; so can your browser.</HelpTip>{m.parent && <Pill tone="fork" icon={<GitFork size={12} aria-hidden="true" />}>Fork</Pill>}</Eyebrow>
          <h1 className="display text-[44px] sm:text-[58px] lg:text-[66px] break-words">
            <span className="font-mono text-[.7em] tracking-[-0.04em]">{m.id}</span> <em className="font-normal text-ink-2">= {infixProgram(m.program)}</em>
          </h1>
          <p className="text-[17px] text-ink-2 leading-relaxed max-w-[620px]">
            Pinned to {m.dataset} v{m.version}{deps.length ? `, calling ${deps.length} published method${deps.length === 1 ? '' : 's'}` : ''}. {m.steps} step{m.steps === 1 ? "" : "s"} of work, dependency depth {m.depth}, output in {unitLabel(m.unit) ?? 'an undocumented unit'}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/contribute?action=record&method=${encodeURIComponent(m.id)}&kind=compute`} className={buttonClass('primary', 'md')}>Record a run</Link>
            <Link href={`/contribute?action=fork&parent=${encodeURIComponent(m.id)}&kind=compute`} className={buttonClass('secondary', 'md')}><GitFork size={16} aria-hidden="true" />Fork this method</Link>
          </div>
        </div>
        {preview != null && (
          <ResultRecord variant="card" state="preview" stamp={false}
            data={{kind: 'preview', id: null, chain, dataset: m.dataset, method: m.id, methodLabel: 'composed', milli: preview,
              unit: m.unit.startsWith('unit:') ? m.unit.slice(5) : null, formula: `${infixProgram(m.program)}, computed by this site from the pinned inputs`, pinned: m.version, revisions: d.revisions}}
            footerExtra={<p className="text-[12.5px] text-paper-ink-2">Not a record. {d.runs.length ? `Recorded ${d.runs.length} time${d.runs.length === 1 ? '' : 's'}; open a run for the realm’s value.` : 'Record a run to make it one.'}</p>} />
        )}
      </div>

      <div className="mt-16 grid gap-12 lg:grid-cols-2 items-start">
        <section aria-labelledby="program" className="flex flex-col gap-4">
          <h2 id="program" className="serif text-[28px] font-medium tracking-[-0.02em]">The program</h2>
          <ProgramView method={m} methods={d.methods} chain={chain} />
          <pre tabIndex={0} aria-label="Program" className="rounded-2xl bg-surface-2 px-4 py-3 font-mono text-[13px] text-ink-2 scrollbox">{m.program}</pre>
          <p className="text-[13px] text-ink-3">At most 24 instructions, a work budget of 96 and dependency depth 4. Units are checked: addition and subtraction need equal units; multiplication needs a dimensionless operand.</p>
        </section>
        <section aria-labelledby="inputs" className="flex flex-col gap-4">
          <h2 id="inputs" className="serif text-[28px] font-medium tracking-[-0.02em]">What it reads</h2>
          <Provenance steps={d.methods.map((x, i) => {
            const input = d.inputs.get(`${x.dataset}/${x.version}`);
            return {kind: i === 0 ? 'method' as const : 'input' as const, fork: Boolean(x.parent), label: i === 0 ? 'This method' : 'Dependency',
              title: <span className="font-mono">{x.id}</span>, href: i === 0 ? `/d/${chain}/${x.dataset}/v/${x.version}` : `/c/${chain}/${x.id}`, digest: input?.sha256,
              detail: <>{x.dataset} v{x.version}: {input ? formatValues(input.values) : 'values unavailable'}{input?.unit ? ` ${input.unit}` : ''} · by <span className="font-mono" title={x.owner}>{shortAddress(x.owner)}</span>{x.parent ? <> · forked from <span className="font-mono">{x.parent}</span></> : ''}</>};
          })} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-[14px] mt-2">
            <dt className="text-ink-3">Author</dt><dd><Link className="link font-mono" href={`/u/${m.owner}`} title={m.owner}>{shortAddress(m.owner)}</Link></dd>
            <dt className="text-ink-3">Parent</dt><dd>{m.parent ? <Link className="link font-mono text-fork" href={`/c/${chain}/${m.parent}`}>{m.parent}</Link> : <span className="text-ink-3">None</span>}</dd>
            <dt className="text-ink-3">Published</dt><dd className="font-mono text-[13px]">{d.block != null ? <>block {d.block}{d.hash && <> · <Link className="link" href={`/tx/${chain}/${d.hash}`}>{shortHash(d.hash, 6, 4)}</Link></>}</> : 'Not in the index'}</dd>
            {d.forks.length > 0 && <><dt className="text-ink-3">Forks</dt><dd className="flex flex-wrap gap-x-3">{d.forks.map(f => <Link key={f.id} className="link font-mono text-fork" href={`/c/${chain}/${f.id}`}>{f.id}</Link>)}</dd></>}
            {d.dependents.length > 0 && <><dt className="text-ink-3">Called by</dt><dd className="flex flex-wrap gap-x-3">{d.dependents.map(f => <Link key={f.id} className="link font-mono" href={`/c/${chain}/${f.id}`}>{f.id}</Link>)}</dd></>}
          </dl>
        </section>
      </div>

      <section aria-labelledby="runs" className="mt-16 flex flex-col gap-4">
        <h2 id="runs" className="serif text-[28px] font-medium tracking-[-0.02em]">Runs of {m.id}</h2>
        <RunsByRevision runs={d.runs} latest={m.version} />
      </section>
      <p className="mt-12 text-[12.5px] text-ink-3">Read from {net.name} at block {d.height.toLocaleString('en-US')}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}. A composed method is pinned to one revision; later revisions need a new method or a fork.</p>
    </div>
  );
}
