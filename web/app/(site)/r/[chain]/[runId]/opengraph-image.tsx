import {loadClassicRecord} from '@/lib/data/record';
import {recordImage, ogSize, textImage} from '@/lib/og';
import {formatMilli, recordNumber, shortAddress} from '@/lib/format';
import {publicURL} from '@/lib/site';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'LivingGraph result record';

export default async function Image({params}: {params: Promise<{chain: string; runId: string}>}) {
  const {chain, runId} = await params;
  const url = `${publicURL()}/r/${chain}/${runId}`;
  const loaded = /^[1-9]\d{0,15}$/.test(runId) ? await loadClassicRecord(chain, Number(runId)) : null;
  if (loaded?.status !== 'ok') return textImage('This record isn’t', 'on this chain.', null, url);
  const d = loaded.data;
  return recordImage({
    eyebrow: `Result record · ${recordNumber(d.run.id)}`, title: `${d.dataset.id} · ${d.model.algorithm}`, number: formatMilli(d.run.milli),
    formula: d.record.formula, chain, url, datasetId: d.dataset.id, revisions: d.revisions, pinned: d.run.version,
    footer: [['Method', d.model.id], ['Recorded by', shortAddress(d.run.runner)], ['Block', d.event ? String(d.event.height) : 'not indexed'], ['Chain', chain]],
  });
}
