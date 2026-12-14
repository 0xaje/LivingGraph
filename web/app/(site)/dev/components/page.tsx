import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import type {ReactNode} from 'react';
import {ResultRecord, RecordSkeleton, type RecordData} from '@/components/record/ResultRecord';
import {RingSeal} from '@/components/brand/RingSeal';
import {ReplayStamp} from '@/components/brand/ReplayStamp';
import {LogoMark, Wordmark} from '@/components/brand/Logo';
import {Button} from '@/components/ui/Button';
import {Eyebrow, Kbd, Pill, type Tone} from '@/components/ui/Pill';
import {Banner, EmptyState, ErrorState} from '@/components/ui/States';
import {CodeBlock} from '@/components/ui/CodeBlock';

export const metadata: Metadata = {title: 'Components', robots: {index: false, follow: false}};

// Sample values for design review only; this page is off in production builds.
const sample: RecordData = {kind: 'run', id: 1, chain: 'dev', dataset: 'rainfall', method: 'rainfall-mean', methodLabel: 'mean',
  milli: 20000, unit: 'mm', formula: '(12 + 18 + 30) ÷ 3', pinned: 1, revisions: [[12, 18, 30], [24, 36, 48]], runner: 'g1nnnnrnd7m2k44kmzr79kk4840zy08ptx8u6h6u', block: 13};

function Group({title, children}: {title: string; children: ReactNode}) {
  return <section className="flex flex-col gap-5 border-t border-line pt-8"><h2 className="serif text-[28px]">{title}</h2>{children}</section>;
}

export default function ComponentsPage() {
  if (process.env.NODE_ENV === 'production' && process.env.LIVINGGRAPH_COMPONENTS !== '1') notFound();
  const tones: Tone[] = ['neutral', 'accent', 'fork', 'verified', 'danger', 'warning'];
  return (
    <div className="container-lg pt-12 pb-24 flex flex-col gap-12">
      <header className="flex flex-col gap-4">
        <Eyebrow rule>Internal</Eyebrow>
        <h1 className="display text-[48px]">Components</h1>
        <Banner tone="warning">Sample values for design review. Nothing on this page is read from a chain.</Banner>
      </header>
      <Group title="Result Record states">
        <div className="grid gap-6 lg:grid-cols-2">
          {(['recorded', 'replaying', 'match', 'mismatch', 'unavailable'] as const).map(s => (
            <div key={s} className="flex flex-col gap-2"><code className="font-mono text-[12.5px] text-ink-3">state=&quot;{s}&quot;</code>
              <ResultRecord data={sample} state={s} variant="card" replayMilli={s === 'mismatch' ? 19999 : 20000} stampDelay={0} /></div>
          ))}
          <div className="flex flex-col gap-2"><code className="font-mono text-[12.5px] text-ink-3">kind=&quot;preview&quot;</code>
            <ResultRecord data={{...sample, kind: 'preview', id: null, runner: null, block: null}} state="preview" variant="card" /></div>
          <div className="flex flex-col gap-2"><code className="font-mono text-[12.5px] text-ink-3">skeleton</code><RecordSkeleton variant="card" /></div>
        </div>
      </Group>
      <Group title="Seal, stamp and mark">
        <div className="flex flex-wrap items-center gap-10">
          <RingSeal datasetId="rainfall" revisions={sample.revisions} pinned={1} size={176} tone="page" title="Seal, v1 pinned" />
          <RingSeal datasetId="rainfall" revisions={sample.revisions} pinned={2} size={176} tone="page" title="Seal, v2 pinned" />
          <ReplayStamp size={130} tone="surface" land={false} />
          <span className="flex items-center gap-2.5"><LogoMark size={40} /><Wordmark size={28} /></span>
        </div>
      </Group>
      <Group title="Buttons and pills">
        <div className="flex flex-wrap gap-3">
          {(['primary', 'secondary', 'ghost', 'ink', 'danger'] as const).map(v => <Button key={v} variant={v}>{v}</Button>)}
          <Button busy>Busy</Button>
        </div>
        <div className="flex flex-wrap gap-2">{tones.map(t => <Pill key={t} tone={t}>{t}</Pill>)}<Kbd>/</Kbd></div>
      </Group>
      <Group title="States">
        <EmptyState title="No runs yet" body="Record the first run of this method on any revision." action={{href: '/contribute', label: 'Record a run'}} />
        <ErrorState title="Couldn’t reach the network" reason="The read service did not answer within six seconds." next="Nothing was written." retryHref="/dev/components" />
        <Banner tone="info">An informational banner.</Banner>
        <Banner tone="danger">A danger banner.</Banner>
      </Group>
      <Group title="Code">
        <CodeBlock lang="bash" code={'curl -s "http://localhost:3000/api/replay?id=1"'} />
      </Group>
    </div>
  );
}
