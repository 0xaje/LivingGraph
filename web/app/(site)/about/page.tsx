import type {Metadata} from 'next';
import Link from 'next/link';
import {DocsLayout, DocSection} from '@/components/docs/DocsLayout';

export const metadata: Metadata = {title: 'About', description: 'Why LivingGraph exists and how it is built.'};

export default function AboutPage() {
  return (
    <DocsLayout current="/about" eyebrow="About" title="Every answer has a history." italic="We keep it." toc={[]}
      lead="LivingGraph is a public record of computed results on Gno.land. Each number names the exact dataset revision and method that produced it, and anyone can replay it.">
      <DocSection id="why" title="Why">
        <p>A published statistic usually arrives without its working. When the data is corrected or a different method is used, the old number quietly disappears or stops meaning what it did. LivingGraph keeps both: revisions are append-only, methods carry their author and parent, and each run pins the revision it read.</p>
        <p>That makes two kinds of question answerable in seconds: <strong>where did this number come from</strong>, and <strong>why do these two numbers differ</strong>.</p>
      </DocSection>
      <DocSection id="how" title="How it is built">
        <p>Three Gno realms hold the record: datasets, classic methods and runs, and composed methods. A small read service validates the chain and indexes block and transaction evidence. This site reads through it and never holds a key; contributions are signed in Adena.</p>
        <p>Read the <Link href="/methodology" className="link text-accent">methodology</Link>, the <Link href="/evidence" className="link text-accent">evidence</Link> or the <Link href="/developers" className="link text-accent">developer guide</Link>.</p>
      </DocSection>
      <DocSection id="independence" title="Independence">
        <p>LivingGraph is independent software. Gno.land and Adena are named to identify the network and wallet it uses, not to imply endorsement.</p>
      </DocSection>
    </DocsLayout>
  );
}
