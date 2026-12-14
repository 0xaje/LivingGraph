import type {Metadata} from 'next';
import {configuredChain} from '@/lib/gno/server';
import {ReceiptsList} from '@/components/tx/ReceiptsList';
import {Eyebrow} from '@/components/ui/Pill';
import {ErrorState} from '@/components/ui/States';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'Receipts', description: 'Transactions sent from this browser, and a lookup for any LivingGraph transaction hash.'};

export default async function ReceiptsPage() {
  const chain = await configuredChain();
  return (
    <div className="container-lg pt-12 sm:pt-16 pb-24">
      <div className="flex flex-col gap-4 max-w-[820px] mb-10">
        <Eyebrow rule>Receipts</Eyebrow>
        <h1 className="display text-[44px] sm:text-[60px]">Every hash, <em className="font-normal text-ink-2">kept until it lands.</em></h1>
        <p className="text-[17px] text-ink-2 leading-relaxed">A receipt is read from the chain by exact hash. Re-checking never signs anything again.</p>
      </div>
      {chain ? <ReceiptsList chain={chain} /> : <ErrorState title="The network is unknown" reason="The read service could not be reached, so receipts cannot be checked right now." retryHref="/receipts" />}
    </div>
  );
}
