'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {useRouter} from 'next/navigation';
import {RotateCcw, Search, Trash2} from 'lucide-react';
import {forgetReceipt, loadReceipts, updateReceipt, type TrackedReceipt} from '@/lib/local';
import {readClient} from '@/lib/gno/client';
import type {Receipt} from '@/lib/gno/types';
import {HASH} from '@/lib/receipt';
import {shortHash, timeAgo} from '@/lib/format';
import {Button} from '@/components/ui/Button';
import {cn} from '@/lib/cn';

const tone: Record<TrackedReceipt['status'], string> = {
  confirmed: 'text-verified', failed: 'text-danger', submitted: 'text-warning', 'not-found': 'text-warning', unavailable: 'text-ink-3',
};
const words: Record<TrackedReceipt['status'], string> = {confirmed: 'Confirmed', failed: 'Failed', submitted: 'Waiting for a block', 'not-found': 'Not seen yet', unavailable: 'Node unreachable'};

/** Hashes this browser has sent, a re-check for each, and a lookup that takes hex or base64. */
export function ReceiptsList({chain}: {chain: string}) {
  const router = useRouter();
  const [items, setItems] = useState<TrackedReceipt[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setItems(loadReceipts()), []);

  async function recheck(r: TrackedReceipt) {
    setBusy(r.hash);
    const res = await readClient<Receipt>(`/api/transaction?hash=${encodeURIComponent(r.hash)}`);
    if (res.ok) updateReceipt(r.hash, r.chain, {status: res.data.status, height: res.data.height});
    else updateReceipt(r.hash, r.chain, {status: res.status === 404 ? 'not-found' : 'unavailable'});
    setItems(loadReceipts());
    setBusy(null);
  }

  function lookup(e: React.FormEvent) {
    e.preventDefault();
    const h = query.trim();
    if (!HASH.test(h)) { setError('Enter a 32-byte transaction hash: 64 hex characters or 44 base64 characters.'); return; }
    setError(null);
    router.push(`/tx/${chain}/${encodeURIComponent(h)}`);
  }

  return (
    <div className="flex flex-col gap-10">
      <form onSubmit={lookup} className="flex flex-col gap-2 max-w-[720px]" noValidate>
        <label htmlFor="lookup" className="font-semibold text-[14px]">Look up a transaction</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input id="lookup" value={query} onChange={e => setQuery(e.target.value)} spellCheck={false} autoComplete="off"
              aria-invalid={Boolean(error)} aria-describedby="lookup-hint"
              className="h-12 w-full rounded-full border border-line-strong bg-surface pl-10 pr-4 font-mono text-[14px]" placeholder="Hex or base64 hash" />
          </div>
          <Button type="submit" size="md">Check</Button>
        </div>
        <p id="lookup-hint" className={cn('text-[13px]', error ? 'text-danger' : 'text-ink-3')}>{error ?? `Checked against ${chain} by exact hash.`}</p>
      </form>

      <section aria-labelledby="tracked" className="flex flex-col gap-4">
        <h2 id="tracked" className="serif text-[28px] font-medium tracking-[-0.02em]">Sent from this browser</h2>
        {items == null ? <div className="h-24 rounded-[22px] bg-surface animate-pulse" aria-busy="true" /> : items.length === 0 ? (
          <p className="text-[15px] text-ink-2">No transactions yet. Hashes you send from <Link href="/contribute" className="link text-accent">Contribute</Link> appear here, stored only in this browser.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line rounded-[22px] border border-line bg-surface">
            {items.map(r => (
              <li key={r.chain + r.hash} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3.5">
                <div className="flex flex-col min-w-0 flex-1">
                  <Link href={`/tx/${r.chain}/${r.hash}`} className="font-semibold link">{r.label}</Link>
                  <span className="font-mono text-[12.5px] text-ink-3">{shortHash(r.hash, 10, 6)} · {r.chain} · {timeAgo(r.at)}</span>
                </div>
                <span className={cn('text-[13.5px] font-semibold', tone[r.status])}>{words[r.status]}{r.height ? ` · block ${r.height}` : ''}</span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="md" busy={busy === r.hash} onClick={() => recheck(r)} icon={<RotateCcw size={15} aria-hidden="true" />}>Re-check</Button>
                  <button type="button" onClick={() => { forgetReceipt(r.hash, r.chain); setItems(loadReceipts()); }} aria-label={`Forget ${r.label}`}
                    className="size-11 grid place-items-center rounded-full text-ink-3 hover:text-danger"><Trash2 size={16} aria-hidden="true" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
