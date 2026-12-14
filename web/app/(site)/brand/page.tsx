import type {Metadata} from 'next';
import {Download} from 'lucide-react';
import {DocsLayout, DocSection, DocTable} from '@/components/docs/DocsLayout';
import {RingSeal} from '@/components/brand/RingSeal';
import {ReplayStamp} from '@/components/brand/ReplayStamp';
import {brandAssets} from '@/lib/brand';
import {buttonClass} from '@/components/ui/Button';

export const metadata: Metadata = {title: 'Brand kit', description: 'The LivingGraph mark, colours, type and signature elements, with SVG downloads.'};

const toc = [{id: 'mark', label: 'Mark'}, {id: 'colour', label: 'Colour'}, {id: 'type', label: 'Type'}, {id: 'signatures', label: 'Signature elements'}, {id: 'voice', label: 'Voice'}];
const colours = [
  ['Ink', '#0C0D10', '#F4F2EC', 'Page background'], ['Paper', '#F3F0E7', '#16141D', 'The Result Record'], ['Accent', '#A594FF', '#4B36D6', 'Actions, pinned rings'],
  ['Verified', '#6FE3B8', '#0B6B4A', 'Matches only'], ['Fork', '#F2B55A', '#8A5106', 'Forks and lineage'], ['Danger', '#FF7A7A', '#B3261E', 'Failures and mismatches'],
];
const demo = [[12, 18, 30], [24, 36, 48]];

export default function BrandPage() {
  return (
    <DocsLayout current="/brand" eyebrow="Brand kit" title="A ring for every revision," italic="a stamp for every match." toc={toc}
      lead="Use the mark as supplied. Do not recolour the core, add effects or set it in a box other than the ones below.">
      <DocSection id="mark" title="Mark">
        <ul className="grid gap-4 sm:grid-cols-2">
          {Object.entries(brandAssets).map(([file, a]) => (
            <li key={file} className="rounded-[20px] border border-line overflow-hidden">
              <div className="h-40 grid place-items-center" style={{background: a.preview}}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/brand-assets/${file}`} alt={`LivingGraph mark, ${a.label.toLowerCase()}`} width={88} height={88} />
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3 bg-surface">
                <span className="text-[14px] font-semibold text-ink">{a.label}</span>
                <a href={`/brand-assets/${file}`} download={file} className={buttonClass('ghost', 'sm')}><Download size={15} aria-hidden="true" />SVG</a>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-[14.5px]">Keep clear space of one core diameter around the mark. Minimum size 16 px. The wordmark is set in Newsreader Semibold.</p>
      </DocSection>
      <DocSection id="colour" title="Colour">
        <DocTable caption="Brand colours in dark and light themes" head={['Role', 'Dark', 'Light', 'Use']} rows={colours.map(([n, d, l, u]) => [
          <strong key="n">{n}</strong>,
          <span key="d" className="flex items-center gap-2 font-mono text-[12.5px]"><span className="size-5 rounded-md border border-line" style={{background: d}} />{d}</span>,
          <span key="l" className="flex items-center gap-2 font-mono text-[12.5px]"><span className="size-5 rounded-md border border-line" style={{background: l}} />{l}</span>, u])} />
        <p className="text-[14.5px]">Green means a replay matched, and nothing else. Colour never carries meaning alone; every status has words.</p>
      </DocSection>
      <DocSection id="type" title="Type">
        <div className="flex flex-col gap-4 rounded-[20px] border border-line p-6">
          <p className="display text-[48px] text-ink">Newsreader <em className="font-normal text-ink-2">for numbers and headlines</em></p>
          <p className="text-[18px] text-ink">Schibsted Grotesk for interface and reading text.</p>
          <p className="font-mono text-[14px] text-ink">IBM Plex Mono for IDs, hashes and code.</p>
        </div>
      </DocSection>
      <DocSection id="signatures" title="Signature elements">
        <div className="grid gap-6 sm:grid-cols-2">
          <figure className="rounded-[20px] border border-line p-6 flex flex-col items-center gap-3">
            <RingSeal datasetId="rainfall" revisions={demo} pinned={1} size={180} tone="page" title="Example seal" />
            <figcaption className="text-[14px] text-center">The <strong>Ring Seal</strong>, drawn from a dataset’s real values: one ring per revision, the pinned one in accent.</figcaption>
          </figure>
          <figure className="rounded-[20px] border border-line p-6 flex flex-col items-center gap-3">
            <ReplayStamp size={150} tone="surface" land={false} />
            <figcaption className="text-[14px] text-center">The <strong>Replay Stamp</strong>, shown only after Gno replayed a run and it matched.</figcaption>
          </figure>
        </div>
      </DocSection>
      <DocSection id="voice" title="Voice">
        <ul className="flex flex-col gap-2 list-disc pl-5">
          <li>Plain, specific and calm. Say what happened and what to do next.</li>
          <li>Numbers to the thousandth, with their revision and method.</li>
          <li>No emoji, no exclamation marks, no hype words.</li>
          <li>Never claim more than a replay proves.</li>
        </ul>
      </DocSection>
    </DocsLayout>
  );
}
