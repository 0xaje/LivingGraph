import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {chainCheck} from '@/lib/data/record';
import {getTransaction} from '@/lib/gno/server';
import {HASH} from '@/lib/receipt';
import {ReceiptView} from '@/components/tx/ReceiptView';
import {Unavailable, WrongChain} from '@/components/record/RecordStates';
import {Eyebrow} from '@/components/ui/Pill';
import {shortHash} from '@/lib/format';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{chain: string; hash: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {hash} = await params;
  return {title: `Receipt ${shortHash(decodeURIComponent(hash), 8, 6)}`, description: 'A LivingGraph transaction receipt, checked against the chain by exact hash.'};
}

export default async function TxPage({params}: Props) {
  const {chain, hash: raw} = await params;
  const hash = decodeURIComponent(raw);
  if (!HASH.test(hash)) notFound();
  const check = await chainCheck(chain);
  if (!check.ok) {
    const r = check.result;
    if (r.status === 'wrong-chain') return <WrongChain requested={chain} configured={r.configured} path={`/tx/${chain}/${raw}`} />;
    return <Unavailable what="this transaction" error={r.status === 'unavailable' ? r.error : 'Unavailable.'} retry={`/tx/${chain}/${raw}`} />;
  }
  const read = await getTransaction(hash);
  const initial = read.ok ? read.data : null;
  return (
    <div className="container-lg pt-10 sm:pt-14 pb-24 max-w-[920px]">
      <nav aria-label="Breadcrumb" className="text-[13px] text-ink-3 flex flex-wrap gap-1.5">
        <Link href="/receipts" className="hover:text-ink">Receipts</Link><span aria-hidden="true">/</span>
        <span aria-current="page" className="text-ink font-mono">{shortHash(hash, 8, 6)}</span>
      </nav>
      <Eyebrow className="mt-6 mb-4">Transaction receipt</Eyebrow>
      <ReceiptView chain={chain} hash={initial?.hash ?? hash} initial={initial} />
    </div>
  );
}
