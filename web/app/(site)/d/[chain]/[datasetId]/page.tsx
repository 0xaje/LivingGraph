import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {loadDatasetPage} from '@/lib/data/dataset';
import {DatasetView} from '@/components/library/DatasetView';
import {Unavailable, WrongChain} from '@/components/record/RecordStates';
import {networkFor} from '@/lib/network';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{chain: string; datasetId: string}>; searchParams: Promise<Record<string, string | string[] | undefined>>};
import {SLUG as ID} from '@/lib/adena/actions';

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {chain, datasetId} = await params;
  const loaded = ID.test(datasetId) ? await loadDatasetPage(chain, datasetId) : null;
  if (loaded?.status !== 'ok') return {title: `Dataset ${datasetId}`};
  const d = loaded.data;
  return {title: `${d.dataset.id} · dataset`, description: `${d.dataset.id} on ${networkFor(chain).name}: ${d.dataset.latest} immutable revisions, the methods that read it and every run they recorded.`};
}

export default async function DatasetPage({params, searchParams}: Props) {
  const {chain, datasetId} = await params;
  if (!ID.test(datasetId)) notFound();
  const loaded = await loadDatasetPage(chain, datasetId);
  if (loaded.status === 'not-found') notFound();
  if (loaded.status === 'wrong-chain') return <WrongChain requested={chain} configured={loaded.configured} path={`/d/${chain}/${datasetId}`} />;
  if (loaded.status === 'unavailable') return <Unavailable what={`dataset ${datasetId}`} error={loaded.error} retry={`/d/${chain}/${datasetId}`} />;
  const sp = await searchParams;
  const v = Number(sp.v);
  const selected = Number.isInteger(v) && v >= 1 && v <= loaded.data.dataset.latest ? v : loaded.data.dataset.latest;
  return <DatasetView d={loaded.data} selected={selected} />;
}
