import Link from 'next/link';
import {ArrowRight, BookOpen, Check, RotateCcw, X} from 'lucide-react';
import {RingSeal} from '@/components/brand/RingSeal';
import {ReplayStamp} from '@/components/brand/ReplayStamp';
import {HeroRecord} from '@/components/home/HeroRecord';
import {ScrollLit} from '@/components/home/ScrollLit';
import {Ticker} from '@/components/home/Ticker';
import {TryIt} from '@/components/home/TryIt';
import {SmoothScroll} from '@/components/home/SmoothScroll';
import {RecentHighlight} from '@/components/home/RecentHighlight';
import {StoryGraph} from '@/components/graph/StoryGraph';
import {ResultRecord} from '@/components/record/ResultRecord';
import {Accordion} from '@/components/ui/Accordion';
import {ButtonLink} from '@/components/ui/Button';
import {CodeBlock} from '@/components/ui/CodeBlock';
import {Counter} from '@/components/ui/Scramble';
import {Eyebrow, SectionHeading} from '@/components/ui/Pill';
import {Reveal} from '@/components/ui/Reveal';
import {EmptyState} from '@/components/ui/States';
import {loadHome} from '@/lib/data/home';
import {formatDelta, formatMilli} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {faqs, notProves, proves} from '@/lib/copy';
import {publicURL} from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const home = await loadHome();
  const net = home ? networkFor(home.chain) : null;
  const sourceLine = home && net
    ? `Read from the LivingGraph realms on ${net.name} at block ${home.height.toLocaleString('en-US')}.${net.kind !== 'mainnet' ? ` ${net.dataLabel}, labelled as such until the mainnet deployment.` : ''}`
    : 'The LivingGraph read service is unreachable right now, so no live figures are shown.';
  const tryIt = home?.tryIt;
  const peak = tryIt?.combos.find(c => c.key === `${tryIt.revisions[1].version}:${tryIt.methods[1].id}`);
  const meanV2 = tryIt?.combos.find(c => c.key === `${tryIt.revisions[1].version}:${tryIt.methods[0].id}`);

  return (
    <>
      <SmoothScroll />
      {/* HERO */}
      <section className="relative container-lg pt-14 sm:pt-[72px] pb-14 grid gap-12 lg:grid-cols-2 items-center overflow-x-clip">
        <div aria-hidden="true" className="glow absolute -right-[400px] -top-[200px] size-[900px] rounded-full pointer-events-none" />
        <div className="relative flex flex-col gap-7">
          <Link href="/methodology" className="rise self-start flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 border border-line-strong rounded-full text-[13px] text-ink-2 hover:text-ink min-h-11">
            <span className="font-mono bg-accent text-accent-ink px-2.5 py-[3px] rounded-full text-[11px] font-semibold">GNO.LAND</span>
            Reproducible research, recorded on chain <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <h1 className="display text-[50px] sm:text-[72px] lg:text-[92px]">
            <span className="rise block" style={{animationDelay: '60ms'}}>The data changed.</span>
            <em className="rise block font-normal text-accent" style={{animationDelay: '120ms'}}>The answer remembers.</em>
          </h1>
          <p className="rise text-[16px] sm:text-[19px] leading-[1.6] text-ink-2 max-w-[520px]" style={{animationDelay: '180ms'}}>
            LivingGraph ties every result to the exact dataset revision and method that produced it, and keeps that record on Gno.land. Open any number, see where it came from, and replay it yourself.
          </p>
          <div className="rise flex flex-col sm:flex-row gap-3" style={{animationDelay: '240ms'}}>
            <ButtonLink href={home?.hero ? `/r/${home.chain}/${home.hero.id}` : '/records'} size="lg" icon={<RotateCcw size={18} aria-hidden="true" />}>Replay a result</ButtonLink>
            <ButtonLink href="/atlas" size="lg" variant="secondary" iconRight={<ArrowRight size={16} aria-hidden="true" />}>Explore the atlas</ButtonLink>
          </div>
          <p className="font-mono text-[12px] text-ink-3 flex gap-3.5 flex-wrap">
            <span>No wallet to explore</span><span aria-hidden="true">·</span><span>Replays run in Gno</span><span aria-hidden="true">·</span><span>Every number has a receipt</span>
          </p>
        </div>
        <div className="relative">
          {home?.hero ? <HeroRecord data={home.hero} latest={home.heroLatest} fork={home.heroFork} /> : (
            <EmptyState title={home ? `No featured record on ${net?.name} yet` : 'The read service is unavailable'}
              body={home ? 'The featured case has not been recorded on this network. Every record that exists is in the atlas.' : 'Live records appear here once the LivingGraph read service answers.'}
              action={home ? {href: '/atlas', label: 'Open the atlas'} : {href: '/status', label: 'Check network status'}} />
          )}
        </div>
      </section>

      {/* LIVE STRIP */}
      {home && <Ticker items={home.ticker} />}
      <div className="container-lg pt-10">
        {home && (
          <dl className="grid grid-cols-2 lg:grid-cols-4 border border-line rounded-[20px] bg-surface overflow-hidden">
            {[
              ['Datasets published', home.stats.datasets, null],
              ['Methods, including forks', home.stats.methods, null],
              ['Recorded runs', home.stats.runs, null],
              ['Replays that match', home.stats.matched, home.stats.replayed],
            ].map(([label, value, of], i) => (
              <div key={label as string} className={`p-6 flex flex-col gap-2.5 border-line ${i % 2 === 0 ? 'border-r' : ''} ${i < 2 ? 'border-b lg:border-b-0' : ''} ${i === 1 ? 'lg:border-r' : ''}`}>
                <dt className="text-[13px] text-ink-2">{label}</dt>
                <dd className="serif tabular text-[40px] sm:text-[44px] font-medium leading-none">
                  <Counter value={value as number} />{of != null && <span className="text-ink-3 text-[26px]"> / {of as number}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-3 text-[12.5px] text-ink-3">{sourceLine}{home ? ' Replays: the latest recorded runs, recomputed in Gno within the last minute.' : ''}</p>
      </div>

      {/* WHY */}
      <section className="container-lg section flex flex-col gap-14">
        <Eyebrow rule>Why this exists</Eyebrow>
        <ScrollLit lead="A number in last quarter’s report was right when it was made."
          rest="Since then the data was corrected, the method was tweaked, and nobody can say which version produced the figure everyone still quotes." />
        <Reveal className="grid md:grid-cols-3 border border-line rounded-[22px] overflow-hidden bg-surface">
          {[
            ['01', 'Spreadsheets overwrite.', 'Fix a cell and the old answer is gone, along with any record of why it was different.'],
            ['02', 'Notebooks drift.', 'The code behind the chart ran once, on someone’s laptop, against a file that has since moved.'],
            ['03', 'On Gno, the record stays.', 'Every revision, method and run is public and append-only. A replay reads exactly what the original run read.'],
          ].map(([n, h, p], i) => (
            <div key={n} className={`p-7 sm:p-8 flex flex-col gap-3.5 border-line ${i < 2 ? 'border-b md:border-b-0 md:border-r' : ''}`}>
              <span className={`serif italic text-[34px] ${i === 2 ? 'text-accent' : 'text-ink-3'}`}>{n}</span>
              <h3 className="serif text-2xl font-medium">{h}</h3>
              <p className="text-[15px] leading-relaxed text-ink-2">{p}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* TRY IT */}
      <section id="try" className="mt-20 lg:mt-32 bg-surface border-y border-line">
        <div className="container-lg py-20 lg:py-24 flex flex-col gap-11">
          <div className="flex flex-col gap-4 max-w-[720px]">
            <span className="eyebrow text-accent">Try it</span>
            <h2 className="display text-[38px] sm:text-[52px] lg:text-[64px]">Change one thing. <em className="font-normal text-ink-2">Watch the answer move.</em></h2>
            <p className="text-[16px] sm:text-[17px] leading-relaxed text-ink-2">A result depends on two things you can hold fixed: the data revision and the method. Move one at a time and the record tells you which one moved the number.</p>
          </div>
          {tryIt && home ? <TryIt data={tryIt} chain={home.chain} /> : (
            <EmptyState title="Try it needs the featured case" body={`The featured case is not recorded on ${net?.name ?? 'this network'} yet, so there is nothing real to compare.`} action={{href: '/atlas', label: 'Open the atlas'}} />
          )}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="container-lg section flex flex-col gap-12">
        <SectionHeading eyebrow="How it works" plain="Publish. Compute." italic="Replay." italicTone="accent" />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {n: '1', h: 'Publish', p: 'A data steward publishes a series with its unit, source and license. Each correction becomes a new revision, a new ring. Earlier revisions stay addressable forever.',
              art: <RingSeal datasetId={tryIt?.dataset ?? 'livinggraph'} revisions={tryIt?.seals ?? [[12, 18, 30], [24, 36, 48]]} pinned={null} tone="page" size={150} />},
            {n: '2', h: 'Compute', p: 'An author records a run of their method, or composes a new one from published methods. The record pins the revision it read, the output, the runner and the block.',
              art: (
                <div className="w-[250px] rounded-2xl bg-bg border border-line-strong p-4 flex flex-col gap-2.5">
                  <div className="font-mono text-[11px] text-ink-3 flex justify-between"><span>METHOD · RECORD</span><span>v{tryIt?.revisions[0].version ?? 1}</span></div>
                  <div className="font-mono text-[13px]">{tryIt?.methods[0].id ?? 'method'}</div>
                  <div className="h-px bg-line" />
                  <div className="flex justify-between items-baseline"><span className="text-[12px] text-ink-2">output</span><span className="serif tabular text-[28px]">{tryIt ? formatMilli(tryIt.combos[0].milli) : '—'}</span></div>
                </div>
              )},
            {n: '3', h: 'Replay', p: 'Anyone replays the run in Gno against the pinned revision, or recalculates it in the browser. A matching result gets the stamp. A portable proof file lets anyone check it offline.',
              art: <ReplayStamp size={132} tone="surface" land={false} label="Example replay stamp" />},
          ].map((card, i) => (
            <Reveal key={card.n} delay={i * 60} className="group rounded-[22px] border border-line bg-surface overflow-hidden flex flex-col transition-transform duration-[120ms] hover:-translate-y-0.5">
              <div className="h-[200px] grid place-items-center bg-surface-2 border-b border-line">{card.art}</div>
              <div className="p-6 sm:p-7 flex flex-col gap-2.5">
                <span className="serif italic text-[22px] text-ink-3">{card.n}</span>
                <h3 className="serif text-[26px] font-medium">{card.h}</h3>
                <p className="text-[15px] leading-relaxed text-ink-2">{card.p}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ANATOMY */}
      {home?.story && tryIt && (
        <section className="container-lg section flex flex-col gap-8">
          <div className="flex flex-col gap-4 max-w-[560px]">
            <Eyebrow>Anatomy of a result</Eyebrow>
            <h2 className="display text-[38px] sm:text-[52px] lg:text-[68px]">One dataset, <em className="font-normal text-ink-2">six moments.</em></h2>
            <p className="text-[16px] leading-relaxed text-ink-2">Scroll through the life of one number. The graph redraws at each step{home.story.real ? ', and every block is the real block from the evidence index.' : '.'}</p>
          </div>
          <StoryGraph steps={home.story.steps} real={home.story.real}
            labels={{dataset: tryIt.dataset, base: tryIt.methods[0].id, fork: tryIt.methods[1].id,
              runs: [formatMilli(tryIt.combos[0].milli), formatMilli(meanV2?.milli ?? 0), formatMilli(peak?.milli ?? 0)]}}
            diff={{same: `v${tryIt.revisions[1].version}`, methods: 'mean → peak', delta: peak && meanV2 ? formatDelta(peak.milli - meanV2.milli) : '—'}} />
        </section>
      )}

      {/* RECENTLY RECORDED */}
      <section id="records" className="container-lg section flex flex-col gap-10">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <SectionHeading eyebrow="Records" plain="Recently" italic="recorded." />
          <ButtonLink href="/records" variant="secondary" iconRight={<ArrowRight size={16} aria-hidden="true" />}>All records</ButtonLink>
        </div>
        {home?.recent.length ? (
          <>
            <RecentHighlight chain={home.chain} latestRunId={home.latestRunId} />
            <div className="grid gap-5 md:grid-cols-3">
              {home.recent.map(r => (
                <ResultRecord key={r.id} variant="card" data={r} state={r.matches ? 'match' : r.matches === false ? 'mismatch' : 'recorded'}
                  href={`/r/${r.chain}/${r.id}`} stamp={false} />
              ))}
            </div>
            <p className="text-[12.5px] text-ink-3">{net?.kind === 'mainnet' ? 'Records from gnoland-1.' : `${net?.dataLabel} from ${net?.name}. Mainnet records replace these once the realms are deployed.`}</p>
          </>
        ) : <EmptyState title={`No runs on ${net?.name ?? 'this network'} yet`} body="Record the first run of a method and it appears here." action={{href: '/contribute', label: 'Record a run'}} />}
      </section>

      {/* TRUST */}
      <section id="trust" className="container-lg section grid gap-10 lg:grid-cols-[1fr_1.1fr] items-start">
        <div className="flex flex-col gap-5">
          <SectionHeading eyebrow="What a replay proves" plain="Prove the calculation," italic="not the conclusion." />
          <p className="text-[16px] sm:text-[17px] leading-relaxed text-ink-2 max-w-[520px]">A matching replay shows that a method, run on a pinned revision, gives the recorded number. It cannot tell you whether the data was measured well. We say that out loud on every record.</p>
          <Link href="/methodology" className="link text-accent font-semibold inline-flex items-center gap-2 min-h-11 self-start">Read the methodology <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="grid sm:grid-cols-2 border border-line rounded-[22px] overflow-hidden bg-surface">
          <div className="p-7 flex flex-col gap-4 border-b sm:border-b-0 sm:border-r border-line">
            <h3 className="eyebrow text-verified">A replay proves</h3>
            <ul className="flex flex-col gap-3.5">{proves.map(p => <li key={p} className="flex gap-3 text-[15px]"><Check size={18} className="text-verified shrink-0 mt-0.5" aria-hidden="true" />{p}</li>)}</ul>
          </div>
          <div className="p-7 flex flex-col gap-4">
            <h3 className="eyebrow text-ink-3">It does not prove</h3>
            <ul className="flex flex-col gap-3.5">{notProves.map(p => <li key={p} className="flex gap-3 text-[15px] text-ink-2"><X size={18} className="text-ink-3 shrink-0 mt-0.5" aria-hidden="true" />{p}</li>)}</ul>
          </div>
        </div>
      </section>

      {/* DEVELOPERS */}
      <section id="developers" className="container-lg section grid gap-10 lg:grid-cols-2 items-center">
        <div className="flex flex-col gap-6 order-2 lg:order-1">
          <CodeBlock filename="replay.ts" lang="ts" code={`// Read a recorded run and replay it. No wallet, no API key.
const base = "${publicURL()}/api"
const run = await fetch(\`\${base}/object?kind=run&id=1\`).then(r => r.json())
// { item: { model: "${tryIt?.methods[0].id ?? 'rainfall-mean'}", version: 1, milli: ${tryIt?.combos[0].milli ?? 20000} } }
const check = await fetch(\`\${base}/replay?id=1\`).then(r => r.json())
// { milli: ${tryIt?.combos[0].milli ?? 20000}, matches: true }
const proof = await fetch(\`\${base}/run-proof?id=1\`).then(r => r.json())
// portable evidence: input digest, realm source digests, raw tx`} />
          <dl className="grid grid-cols-3 gap-3">
            {[['1', 'read per record'], ['0', 'keys to read or replay'], ['SHA-256', 'digests in every proof']].map(([v, l]) => (
              <div key={l} className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-1">
                <dd className="serif tabular text-[28px] sm:text-[32px] font-medium leading-none order-1">{v}</dd>
                <dt className="text-[12.5px] text-ink-2 order-2">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col gap-6 order-1 lg:order-2">
          <SectionHeading eyebrow="For builders and researchers" plain="Cite the run," italic="not a screenshot." />
          <p className="text-[16px] sm:text-[17px] leading-relaxed text-ink-2">Every dataset, method and run is readable from the realm’s render routes or the read API. Pin a run in a paper, dashboard or notebook and let readers replay it, or download its proof and verify it offline.</p>
          {tryIt && home && (
            <Link href={`/developers#badge`} className="self-start inline-flex items-center gap-2.5 rounded-full border border-verified/40 bg-verified-soft px-4 h-11 font-mono text-[12.5px] text-verified">
              <Check size={15} aria-hidden="true" /> Reproducible · {tryIt.methods[0].id} v{tryIt.revisions[0].version} · {formatMilli(tryIt.combos[0].milli)}
            </Link>
          )}
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/developers" icon={<BookOpen size={17} aria-hidden="true" />}>Read the docs</ButtonLink>
            <ButtonLink href="/developers#badge" variant="secondary">Get the badge</ButtonLink>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-lg section grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div className="flex flex-col gap-5">
          <SectionHeading eyebrow="Questions" plain="The fine print," italic="in plain words." />
          <Link href="/methodology" className="link text-accent font-semibold inline-flex items-center gap-2 min-h-11 self-start">Read the methodology <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <Accordion items={faqs} />
      </section>

      {/* FINAL CALL */}
      <section className="container-lg section">
        <div className="relative overflow-hidden rounded-[26px] border border-line bg-surface px-6 py-16 sm:px-12 sm:py-24 flex flex-col items-center text-center gap-6">
          <div aria-hidden="true" className="absolute inset-0 grid place-items-center opacity-[.18] pointer-events-none">
            <RingSeal datasetId={tryIt?.dataset ?? 'livinggraph'} revisions={tryIt?.seals ?? [[12, 18, 30], [24, 36, 48]]} tone="page" size={560} title="" />
          </div>
          <span className="relative eyebrow text-ink-3">Every answer has a history</span>
          <h2 className="relative display text-[38px] sm:text-[56px] lg:text-[72px] max-w-[880px]">Keep the work <em className="font-normal text-accent">behind the answer.</em></h2>
          <p className="relative text-[16px] sm:text-[17px] text-ink-2 max-w-[540px]">Replay a result in seconds, or publish your own dataset and let the next person build on it.</p>
          <div className="relative flex flex-col sm:flex-row gap-3">
            <ButtonLink href={home?.hero ? `/r/${home.chain}/${home.hero.id}` : '/records'} size="lg" icon={<RotateCcw size={18} aria-hidden="true" />}>Replay a result</ButtonLink>
            <ButtonLink href="/contribute?action=publish" size="lg" variant="secondary">Publish a dataset</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
