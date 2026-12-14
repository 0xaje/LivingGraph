import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {loadDatasetPage} from '@/lib/data/dataset';
import {DatasetView} from '@/components/library/DatasetView';
import {Unavailable, WrongChain} from '@/components/record/RecordStates';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{chain: string; datasetId: string; n: string}>};
import {SLUG as ID} from '@/lib/adena/actions';

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {datasetId, n} = await params;
  return {title: `${datasetId} v${n}`, description: `Revision ${n} of ${datasetId}, its values, documentation and digest, compared with the revision before it.`};
}

export default async function RevisionPage({params}: Props) {
  const {chain, datasetId, n} = await params;
  const v = Number(n);
  if (!ID.test(datasetId) || !/^[1-9]\d{0,8}$/.test(n)) notFound();
  const loaded = await loadDatasetPage(chain, datasetId);
  if (loaded.status === 'not-found') notFound();
  if (loaded.status === 'wrong-chain') return <WrongChain requested={chain} configured={loaded.configured} path={`/d/${chain}/${datasetId}/v/${n}`} />;
  if (loaded.status === 'unavailable') return <Unavailable what={`${datasetId} v${n}`} error={loaded.error} retry={`/d/${chain}/${datasetId}/v/${n}`} />;
  if (v > loaded.data.dataset.latest || !loaded.data.revisions.some(r => r.version === v)) notFound();
  return <DatasetView d={loaded.data} selected={v} diff />;
}
