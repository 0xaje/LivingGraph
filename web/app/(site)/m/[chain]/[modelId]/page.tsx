import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ExternalLink, GitFork} from 'lucide-react';
import {loadMethodPage} from '@/lib/data/method';
import {SLUG} from '@/lib/adena/actions';
import {ForkTree, CompareMatrix} from '@/components/library/MethodParts';
import {RunsByRevision} from '@/components/library/DatasetParts';
import {Unavailable, WrongChain} from '@/components/record/RecordStates';
import {RingSeal} from '@/components/brand/RingSeal';
import {Eyebrow, Pill} from '@/components/ui/Pill';
import {HelpTip} from '@/components/ui/Popover';
import {buttonClass} from '@/components/ui/Button';
import {shortAddress, shortHash} from '@/lib/format';
import {networkFor} from '@/lib/network';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{chain: string; modelId: string}>};

const algorithmText = {
  mean: 'Sum the observations, multiply by 1,000 and divide by their count, truncating toward zero.',
  peak: 'Take the largest observation and multiply it by 1,000.',
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {chain, modelId} = await params;
  const loaded = SLUG.test(modelId) ? await loadMethodPage(chain, modelId) : null;
  if (loaded?.status !== 'ok') return {title: `Method ${modelId}`};
  const {model} = loaded.data;
  return {title: `${model.id} · method`, description: `${model.id}: the ${model.algorithm} of ${model.dataset}${model.parent ? `, forked from ${model.parent}` : ''}. Every run it recorded, by revision.`};
}

export default async function MethodPage({params}: Props) {
  const {chain, modelId} = await params;
  if (!SLUG.test(modelId)) notFound();
  const loaded = await loadMethodPage(chain, modelId);
  if (loaded.status === 'not-found') notFound();
  if (loaded.status === 'wrong-chain') return <WrongChain requested={chain} configured={loaded.configured} path={`/m/${chain}/${modelId}`} />;
  if (loaded.status === 'unavailable') return <Unavailable what={`method ${modelId}`} error={loaded.error} retry={`/m/${chain}/${modelId}`} />;
  const d = loaded.data;
  const {model} = d;
  const net = networkFor(chain);
  const latest = d.dataset?.latest ?? Math.max(1, ...d.runs.map(r => r.version));
  return (
    <div className="container-lg pt-10 sm:pt-14 pb-24">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-3 flex flex-wrap gap-1.5">
        <Link href="/atlas" className="hover:text-ink">Atlas</Link><span aria-hidden="true">/</span>
        <Link href={`/d/${chain}/${model.dataset}`} className="hover:text-ink">{model.dataset}</Link><span aria-hidden="true">/</span>
        <span aria-current="page" className="text-ink">{model.id}</span>
      </nav>
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start">
        <div className="flex flex-col gap-5">
          <Eyebrow>Method · {d.realm}{model.parent && <Pill tone="fork" icon={<GitFork size={12} aria-hidden="true" />}>Fork</Pill>}</Eyebrow>
          <h1 className="display text-[44px] sm:text-[60px] lg:text-[68px] break-words">
            <span className="font-mono text-[.7em] tracking-[-0.04em]">{model.id}</span>, <em className="font-normal text-ink-2">the {model.algorithm} of {model.dataset}.</em>
          </h1>
          <p className="text-[17px] text-ink-2 leading-relaxed max-w-[620px]">{algorithmText[model.algorithm]} Results are milli-units, so 20.000 is stored as the integer 20000.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/contribute?action=fork&parent=${encodeURIComponent(model.id)}`} className={buttonClass('primary', 'md')}><GitFork size={16} aria-hidden="true" />Fork this method</Link>
            <Link href={`/contribute?action=record&method=${encodeURIComponent(model.id)}&version=${latest}`} className={buttonClass('secondary', 'md')}>Record a run on v{latest}</Link>
            {d.gnoweb && <a href={d.gnoweb} target="_blank" rel="noopener noreferrer" className="h-11 px-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent">Open in Gnoweb <ExternalLink size={14} aria-hidden="true" /></a>}
          </div>
        </div>
        <section aria-labelledby="definition" className="rounded-[22px] border border-line bg-surface p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="definition" className="eyebrow text-ink-3">Definition</h2>
            {d.dataset && <RingSeal datasetId={d.dataset.id} revisions={d.revisions} size={72} tone="page" />}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[14px]">
            <dt className="text-ink-3">Algorithm</dt><dd className="font-mono">{model.algorithm}</dd>
            <dt className="text-ink-3">Dataset</dt><dd><Link className="link font-mono" href={`/d/${chain}/${model.dataset}`}>{model.dataset}</Link></dd>
            <dt className="text-ink-3 flex items-center gap-1">Parent <HelpTip term="Fork">A fork is a new method that names the method it came from. The parent and its runs are unchanged.</HelpTip></dt>
            <dd>{model.parent ? <Link className="link font-mono text-fork" href={`/m/${chain}/${model.parent}`}>{model.parent}</Link> : <span className="text-ink-3">None, an original method</span>}</dd>
            <dt className="text-ink-3">Author</dt><dd><Link className="link font-mono" href={`/u/${model.owner}`} title={model.owner}>{shortAddress(model.owner)}</Link></dd>
            <dt className="text-ink-3">Published</dt><dd className="font-mono text-[13px]">{d.block != null ? <>block {d.block.toLocaleString('en-US')}{d.hash && <> · <Link className="link" href={`/tx/${chain}/${d.hash}`}>{shortHash(d.hash, 6, 4)}</Link></>}</> : 'Not in the index'}</dd>
          </dl>
        </section>
      </div>

      <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section aria-labelledby="tree" className="flex flex-col gap-4">
          <h2 id="tree" className="serif text-[28px] font-medium tracking-[-0.02em]">Fork tree</h2>
          <p className="text-[14.5px] text-ink-2">Every method on {model.dataset}. Dashed strands are forks.</p>
          <ForkTree chain={chain} models={d.family} current={model.id} />
        </section>
        <section aria-labelledby="matrix" className="flex flex-col gap-4 min-w-0">
          <h2 id="matrix" className="serif text-[28px] font-medium tracking-[-0.02em]">Methods × revisions</h2>
          <p className="text-[14.5px] text-ink-2">Read down a column to see what the method changes; read along a row to see what the data changes.</p>
          <CompareMatrix chain={chain} models={d.family} runs={d.datasetRuns} latest={latest} current={model.id} />
        </section>
      </div>

      <section aria-labelledby="runs" className="mt-16 flex flex-col gap-4">
        <h2 id="runs" className="serif text-[28px] font-medium tracking-[-0.02em]">Runs of {model.id}</h2>
        <RunsByRevision runs={d.runs} latest={latest} />
      </section>
      <p className="mt-12 text-[12.5px] text-ink-3">Read from {net.name} at block {d.height.toLocaleString('en-US')}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}.</p>
    </div>
  );
}
