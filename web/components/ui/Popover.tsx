'use client';
import {Popover as P} from 'radix-ui';
import Link from 'next/link';
import {HelpCircle} from 'lucide-react';

/** The small "?" beside a term: one sentence and a methodology link. */
export function HelpTip({term, children, href = '/methodology'}: {term: string; children: React.ReactNode; href?: string}) {
  return (
    <P.Root>
      <P.Trigger aria-label={`What is ${term}?`} className="inline-grid place-items-center size-6 -my-1 rounded-full text-ink-3 hover:text-accent align-middle">
        <HelpCircle size={15} aria-hidden="true" />
      </P.Trigger>
      <P.Portal>
        <P.Content sideOffset={6} className="z-[70] max-w-[280px] rounded-2xl border border-line-strong bg-surface p-4 text-sm leading-relaxed text-ink-2 shadow-[var(--shadow-float)]">
          <p><strong className="text-ink">{term}.</strong> {children}</p>
          <Link href={href} className="link mt-2 inline-block text-accent font-semibold">Read the methodology</Link>
          <P.Arrow className="fill-surface" />
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
