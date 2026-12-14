import {loadDatasetPage} from '@/lib/data/dataset';
import {recordImage, ogSize, textImage} from '@/lib/og';
import {shortAddress} from '@/lib/format';
import {publicURL} from '@/lib/site';
import {SLUG} from '@/lib/adena/actions';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'LivingGraph dataset';

export default async function Image({params}: {params: Promise<{chain: string; datasetId: string}>}) {
  const {chain, datasetId} = await params;
  const url = `${publicURL()}/d/${chain}/${datasetId}`;
  const loaded = SLUG.test(datasetId) ? await loadDatasetPage(chain, datasetId) : null;
  if (loaded?.status !== 'ok') return textImage('This dataset isn’t', 'on this chain.', null, url);
  const d = loaded.data;
  const latest = d.revisions.find(r => r.version === d.dataset.latest);
  return recordImage({
    eyebrow: 'Dataset', title: d.dataset.id, number: `v${d.dataset.latest}`,
    formula: `${d.dataset.latest} immutable revision${d.dataset.latest === 1 ? '' : 's'} · ${d.runs.length} recorded run${d.runs.length === 1 ? '' : 's'}`,
    chain, url, datasetId: d.dataset.id, revisions: d.series, pinned: d.dataset.latest,
    footer: [['Observations', String(latest?.count ?? '—')], ['Unit', latest?.unit ?? 'undocumented'], ['License', latest?.license ?? 'not stated'], ['Owner', shortAddress(d.dataset.owner)]],
  });
}
