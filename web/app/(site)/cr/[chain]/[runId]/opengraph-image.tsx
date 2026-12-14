import {loadComposedRecord} from '@/lib/data/record';
import {recordImage, ogSize, textImage} from '@/lib/og';
import {formatMilli, recordNumber, shortAddress} from '@/lib/format';
import {publicURL} from '@/lib/site';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'LivingGraph composed record';

export default async function Image({params}: {params: Promise<{chain: string; runId: string}>}) {
  const {chain, runId} = await params;
  const url = `${publicURL()}/cr/${chain}/${runId}`;
  const loaded = /^[1-9]\d{0,15}$/.test(runId) ? await loadComposedRecord(chain, Number(runId)) : null;
  if (loaded?.status !== 'ok') return textImage('This record isn’t', 'on this chain.', null, url);
  const d = loaded.data;
  return recordImage({
    eyebrow: `Composed record · ${recordNumber(d.run.id)}`, title: d.method.id, number: formatMilli(d.run.milli), formula: d.method.program,
    chain, url, datasetId: d.method.dataset, revisions: d.revisions, pinned: d.method.version,
    footer: [['Protocol', 'bounded-stack/1'], ['Recorded by', shortAddress(d.run.runner)], ['Block', d.event ? String(d.event.height) : 'not indexed'], ['Chain', chain]],
  });
}
