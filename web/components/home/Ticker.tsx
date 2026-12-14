import Link from 'next/link';
import type {TickerItem} from '@/lib/data/home';

const color: Record<TickerItem['kind'], string> = {
  dataset: 'bg-verified', method: 'bg-accent', fork: 'bg-fork', run: 'bg-ink-2', replay: 'bg-verified', composed: 'bg-accent',
};
const shape: Record<TickerItem['kind'], string> = {
  dataset: 'rounded-full', method: 'rotate-45 rounded-[1px]', fork: 'rotate-45 rounded-[1px]', run: 'rounded-[2px]', replay: 'rounded-full', composed: 'rotate-45 rounded-[1px]',
};

/** Real objects from the configured chain. Pauses on hover, focus and reduced motion; the copy is aria-hidden. */
export function Ticker({items}: {items: TickerItem[]}) {
  if (!items.length) return null;
  const row = (hidden: boolean) => items.map((t, i) => (
    <Link key={(hidden ? 'b' : 'a') + i} href={t.href} tabIndex={hidden ? -1 : undefined} aria-hidden={hidden || undefined}
      className="flex items-center gap-2.5 hover:text-ink transition-colors">
      <span aria-hidden="true" className={`size-1.5 ${color[t.kind]} ${shape[t.kind]}`} />{t.label}<span className="text-ink">{t.value}</span>
    </Link>
  ));
  return (
    <section aria-label="Read live from the chain" className="ticker border-y border-line py-4 overflow-hidden mask-fade-x">
      <div className="ticker-track flex gap-10 w-max font-mono text-[13px] text-ink-2 whitespace-nowrap">
        {row(false)}{row(true)}
      </div>
    </section>
  );
}
