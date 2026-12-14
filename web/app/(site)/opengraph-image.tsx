import {loadHome} from '@/lib/data/home';
import {recordImage, ogSize, textImage} from '@/lib/og';
import {formatMilli, recordNumber, shortAddress} from '@/lib/format';
import {publicURL} from '@/lib/site';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'LivingGraph: The data changed. The answer remembers.';

export default async function Image() {
  const home = await loadHome();
  const h = home?.hero;
  if (!home || !h || h.milli == null) return textImage('The data changed.', 'The answer remembers.', home?.chain ?? null, publicURL());
  return recordImage({eyebrow: `Result record · ${recordNumber(h.id!)}`, title: `${h.dataset} · ${h.methodLabel}`, number: formatMilli(h.milli),
    formula: h.formula, chain: home.chain, url: publicURL(), datasetId: h.dataset, revisions: h.revisions, pinned: h.pinned,
    footer: [['Method', h.method], ['Recorded by', shortAddress(h.runner)], ['Block', h.block != null ? String(h.block) : 'not indexed'], ['Chain', home.chain]]});
}
