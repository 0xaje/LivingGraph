import type {Metadata} from 'next';
import Link from 'next/link';
import {DocsLayout, DocSection, DocTable} from '@/components/docs/DocsLayout';
import {notProves, proves} from '@/lib/copy';

export const metadata: Metadata = {title: 'Methodology', description: 'How LivingGraph computes, pins and replays a result, and what a replay cannot prove.'};

const toc = [
  {id: 'arithmetic', label: 'Arithmetic'}, {id: 'pinning', label: 'Pinning'}, {id: 'replay', label: 'Replay'},
  {id: 'composed', label: 'Composed methods'}, {id: 'units', label: 'Units and documentation'}, {id: 'trust', label: 'The trust boundary'},
];

export default function MethodologyPage() {
  return (
    <DocsLayout current="/methodology" eyebrow="Methodology" title="Exact arithmetic," italic="pinned inputs, honest limits." toc={toc}
      lead="LivingGraph keeps three kinds of object: revisions of a dataset, methods that summarise one, and runs that apply a method to one pinned revision. This page says precisely what each guarantees.">
      <DocSection id="arithmetic" title="Arithmetic">
        <p>Observations are whole numbers within ±1,000,000, at most 32 per revision. Results are integers in thousandths (<strong>milli-units</strong>): 20.000 is stored as <code>20000</code>. There is no floating point anywhere, so every machine gets the same answer.</p>
        <DocTable caption="Classic algorithms" head={['Method', 'Definition', 'Example on 12, 18, 30']} rows={[
          [<code key="m">mean</code>, 'sum × 1,000 ÷ count, truncated toward zero', '60 × 1,000 ÷ 3 = 20000 → 20.000'],
          [<code key="m">peak</code>, 'the largest value × 1,000', '30 × 1,000 = 30000 → 30.000'],
        ]} />
        <p>Truncation is toward zero, so the mean of −1 and −2 is −1.500 and the mean of 1, 1 and 2 is 1.333.</p>
      </DocSection>
      <DocSection id="pinning" title="Pinning">
        <p>A revision is immutable. A correction appends the next version; the owner must name the version they expect to be current, so two writers can never overwrite each other. Every run stores the exact revision it read, which is why run 1 still replays to 20.000 after v2 exists.</p>
      </DocSection>
      <DocSection id="replay" title="Replay">
        <p><strong>Replay in Gno</strong> asks the realm to recompute the run from its pinned revision and compare with the stored output. <strong>Reproduce in browser</strong> does the same arithmetic in your browser from values read off the chain. A match means both agree to the thousandth.</p>
        <p>The stamp appears only after a realm replay matched. Previews, such as a method on a revision nobody has recorded, are dashed and labelled “Preview · not recorded”.</p>
      </DocSection>
      <DocSection id="composed" title="Composed methods">
        <p>A composed method is a <code>bounded-stack/1</code> program pinned to one revision. It can call methods published before it, never after, so cycles are impossible. Limits: 24 instructions, 96 steps of work including dependencies, depth 4, and ±1,000,000,000 for any intermediate milli-value. Division truncates toward zero.</p>
      </DocSection>
      <DocSection id="units" title="Units and documentation">
        <p>A revision may carry a unit, a source (<code>https://</code>, <code>ipfs://</code> or <code>doi:</code>) and a license. The chain stores these labels; it does not check that they are true. Composed programs check units: addition and subtraction need equal units, multiplication needs a dimensionless operand, and there is no implicit conversion. Undocumented revisions get a unit scoped to their own dataset, so they cannot be mixed with anything else.</p>
      </DocSection>
      <DocSection id="trust" title="The trust boundary">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[20px] border border-verified/35 bg-verified-soft p-5"><h3 className="font-semibold text-ink mb-2">A record proves</h3><ul className="flex flex-col gap-1.5 text-[15px]">{proves.map(p => <li key={p}>{p}</li>)}</ul></div>
          <div className="rounded-[20px] border border-line p-5"><h3 className="font-semibold text-ink mb-2">It does not prove</h3><ul className="flex flex-col gap-1.5 text-[15px]">{notProves.map(p => <li key={p}>{p}</li>)}</ul></div>
        </div>
        <p>Block and transaction links come from an evidence index that matches exact hashes; they are not an independent inclusion proof. See the <Link href="/evidence" className="link text-accent">evidence</Link> for what has been tested and where.</p>
      </DocSection>
    </DocsLayout>
  );
}
