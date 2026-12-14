import Link from 'next/link';
import {buttonClass} from '@/components/ui/Button';
import {Eyebrow} from '@/components/ui/Pill';
import {configuredChain} from '@/lib/gno/server';
import {networkFor} from '@/lib/network';

/** 404: a dashed, empty seal, the network being read and ways back in. */
export async function NotFoundView() {
  const chain = await configuredChain().catch(() => null);
  const net = chain ? networkFor(chain) : null;
  return (
    <div className="container-lg pt-20 pb-28 grid gap-12 lg:grid-cols-[1fr_320px] items-center">
      <div className="flex flex-col gap-5 max-w-[640px]">
        <Eyebrow rule>404</Eyebrow>
        <h1 className="display text-[48px] sm:text-[64px]">This record isn’t <em className="font-normal text-ink-2">on this chain.</em></h1>
        <p className="text-[17px] text-ink-2 leading-relaxed">
          The address may be mistyped, or the link was made for a different network.
          {net && <> This site is reading <strong className="text-ink">{net.name}</strong> (<code className="font-mono text-[.9em]">{chain}</code>); IDs on another network point to different objects.</>}
        </p>
        <form action="/atlas" className="flex flex-wrap gap-3 mt-2" role="search">
          <label htmlFor="nf-q" className="sr-only">Find a dataset, method or run</label>
          <input id="nf-q" name="q" placeholder="Find a dataset, method or run" className="h-12 flex-1 min-w-[220px] rounded-full border border-line-strong bg-surface px-5 text-[15px]" />
          <button className={buttonClass('primary')}>Search the atlas</button>
        </form>
        <div className="flex flex-wrap gap-3">
          <Link href="/records" className={buttonClass('secondary')}>Browse records</Link>
          <Link href="/" className={buttonClass('ghost')}>Home</Link>
        </div>
      </div>
      <svg viewBox="0 0 320 320" className="w-full max-w-[320px] mx-auto" aria-hidden="true">
        {[140, 112, 84, 56].map((r, i) => <circle key={r} cx="160" cy="160" r={r} fill="none" stroke="var(--line-strong)" strokeWidth="1.4" strokeDasharray={i === 0 ? '5 8' : '2 7'} />)}
        <circle cx="160" cy="160" r="5" fill="var(--ink-3)" />
      </svg>
    </div>
  );
}
