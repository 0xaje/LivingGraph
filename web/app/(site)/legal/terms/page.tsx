import type {Metadata} from 'next';
import {DocsLayout, DocSection} from '@/components/docs/DocsLayout';
import {Banner} from '@/components/ui/States';

export const metadata: Metadata = {title: 'Terms', robots: {index: false}};

export default function TermsPage() {
  return (
    <DocsLayout current="/legal/terms" eyebrow="Legal" title="Terms of use" toc={[]}>
      <Banner tone="info">Draft for the owner’s review. Not yet adopted, and not legal advice.</Banner>
      <DocSection id="software" title="The software">
        <p>The maintainer has not selected a public distribution license for the LivingGraph code. Copyright is retained by the respective rights holders.</p>
      </DocSection>
      <DocSection id="contributions" title="What you publish">
        <p>Contributions are public transactions on a blockchain and cannot be deleted. You are responsible for having the right to publish any dataset and for the accuracy of its unit, source and license labels.</p>
      </DocSection>
      <DocSection id="no-advice" title="No advice">
        <p>A replay verifies computation, not the accuracy of the underlying data. Nothing here is investment, legal or scientific advice. The service is provided as is.</p>
      </DocSection>
    </DocsLayout>
  );
}
