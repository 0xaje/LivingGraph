import {getTransaction} from '@/lib/gno/server';
import {ogSize, textImage} from '@/lib/og';
import {shortHash} from '@/lib/format';
import {publicURL} from '@/lib/site';
import {HASH} from '@/lib/receipt';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'LivingGraph transaction receipt';

export default async function Image({params}: {params: Promise<{chain: string; hash: string}>}) {
  const {chain, hash: raw} = await params;
  const hash = decodeURIComponent(raw);
  const url = `${publicURL()}/tx/${chain}/${raw}`;
  if (!HASH.test(hash)) return textImage('This receipt isn’t', 'on this chain.', null, url);
  const read = await getTransaction(hash);
  const r = read.ok ? read.data : null;
  const line = !r ? 'Status unavailable.' : r.status === 'confirmed' ? `Confirmed at block ${r.height}.` : r.status === 'failed' ? `Failed at block ${r.height}.` : 'Not seen yet.';
  return textImage(`Receipt ${shortHash(hash, 6, 4)}`, line, r?.chain ?? chain, url);
}
