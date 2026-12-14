import {loadMethodPage} from '@/lib/data/method';
import {recordImage, ogSize, textImage} from '@/lib/og';
import {formatMilli, shortAddress} from '@/lib/format';
import {publicURL} from '@/lib/site';
import {SLUG} from '@/lib/adena/actions';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'LivingGraph method';

export default async function Image({params}: {params: Promise<{chain: string; modelId: string}>}) {
  const {chain, modelId} = await params;
  const url = `${publicURL()}/m/${chain}/${modelId}`;
  const loaded = SLUG.test(modelId) ? await loadMethodPage(chain, modelId) : null;
  if (loaded?.status !== 'ok') return textImage('This method isn’t', 'on this chain.', null, url);
  const d = loaded.data;
  const latest = [...d.runs].sort((a, b) => b.version - a.version || b.id - a.id)[0];
  return recordImage({
    eyebrow: d.model.parent ? `Method · fork of ${d.model.parent}` : 'Method',
    title: `${d.model.id} · ${d.model.algorithm} of ${d.model.dataset}`,
    number: latest ? formatMilli(latest.milli) : '—',
    formula: latest ? `latest run on v${latest.version} · ${d.runs.length} run${d.runs.length === 1 ? '' : 's'}` : 'No run recorded yet',
    chain, url, datasetId: d.model.dataset, revisions: d.revisions, pinned: latest?.version ?? null,
    footer: [['Algorithm', d.model.algorithm], ['Author', shortAddress(d.model.owner)], ['Block', d.block ? String(d.block) : 'not indexed'], ['Chain', chain]],
  });
}
