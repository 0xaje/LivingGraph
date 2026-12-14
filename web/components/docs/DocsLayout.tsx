import Link from 'next/link';
import type {ReactNode} from 'react';
import {Eyebrow} from '@/components/ui/Pill';
import {cn} from '@/lib/cn';

const pages = [
  {href: '/developers', label: 'Developers'},
  {href: '/methodology', label: 'Methodology'},
  {href: '/evidence', label: 'Evidence'},
  {href: '/status', label: 'Status'},
  {href: '/brand', label: 'Brand'},
  {href: '/about', label: 'About', group: true},
  {href: '/security', label: 'Security'},
  {href: '/legal/terms', label: 'Terms'},
  {href: '/legal/privacy', label: 'Privacy'},
];

/** Sticky left nav (a horizontal scroller on mobile), content at 720 px. */
export function DocsLayout({current, eyebrow, title, italic, lead, toc, children}:
  {current: string; eyebrow: string; title: string; italic?: string; lead?: ReactNode; toc: {id: string; label: string}[]; children: ReactNode}) {
  return (
    <div className="container-lg pt-12 sm:pt-16 pb-24 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Documentation" className="lg:sticky lg:top-24 lg:self-start max-lg:-mx-5 max-lg:px-5 max-lg:overflow-x-auto max-lg:scrollbox">
        <ul className="flex lg:flex-col gap-1 max-lg:whitespace-nowrap">
          {pages.map(p => (
            <li key={p.href} className={cn('group' in p && 'lg:mt-4 lg:pt-4 lg:border-t lg:border-line')}>
              <Link href={p.href} aria-current={p.href === current ? 'page' : undefined}
                className={cn('flex items-center min-h-11 px-3 rounded-xl text-[14.5px] font-semibold', p.href === current ? 'bg-surface-2 text-ink' : 'text-ink-2 hover:text-ink')}>{p.label}</Link>
              {p.href === current && toc.length > 0 && (
                <ul className="hidden lg:flex flex-col border-l border-line ml-3 my-1">
                  {toc.map(t => <li key={t.id}><a href={`#${t.id}`} className="block py-1.5 pl-3 text-[13.5px] text-ink-3 hover:text-ink">{t.label}</a></li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <article className="min-w-0 max-w-[720px] flex flex-col gap-12">
        <header className="flex flex-col gap-4">
          <Eyebrow rule>{eyebrow}</Eyebrow>
          <h1 className="display text-[44px] sm:text-[56px]">{title}{italic && <> <em className="font-normal text-ink-2">{italic}</em></>}</h1>
          {lead && <div className="text-[17px] text-ink-2 leading-relaxed">{lead}</div>}
        </header>
        {children}
      </article>
    </div>
  );
}

export function DocSection({id, title, children}: {id: string; title: string; children: ReactNode}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="flex flex-col gap-4 scroll-mt-28">
      <h2 id={`${id}-h`} className="serif text-[30px] font-medium tracking-[-0.02em]">{title}</h2>
      <div className="flex flex-col gap-4 text-[16px] leading-relaxed text-ink-2 [&_strong]:text-ink [&_code]:font-mono [&_code]:text-[.9em] [&_code]:text-ink">{children}</div>
    </section>
  );
}

export function DocTable({caption, head, rows}: {caption: string; head: string[]; rows: ReactNode[][]}) {
  return (
    <div className="relative rounded-[20px] border border-line overflow-x-auto scrollbox" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full min-w-[520px] text-[14px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface text-left text-[12.5px] text-ink-2"><tr className="border-b border-line">{head.map(h => <th key={h} scope="col" className="px-4 h-11 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0 align-top">{r.map((c, j) => <td key={j} className="px-4 py-2.5 text-ink">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
