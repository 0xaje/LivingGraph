'use client';
import {Dialog as D} from 'radix-ui';
import {X} from 'lucide-react';
import type {ReactNode} from 'react';
import {cn} from '@/lib/cn';

/** Focus-trapped dialog or bottom sheet; Esc closes; scrim blurs 8 px. */
export function Dialog({open, onOpenChange, title, description, children, sheet = false, wide = false}:
  {open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: ReactNode; children: ReactNode; sheet?: boolean; wide?: boolean}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-[60] bg-[var(--scrim)] backdrop-blur-[8px] data-[state=open]:animate-[lg-rise_200ms_var(--ease-out)]" />
        <D.Content className={cn('fixed z-[61] bg-surface border border-line shadow-[var(--shadow-float)] p-6 sm:p-7 flex flex-col gap-5 outline-none',
          'data-[state=open]:animate-[lg-rise_200ms_var(--ease-out)] max-h-[92dvh] overflow-y-auto',
          sheet ? 'inset-x-0 bottom-0 rounded-t-[26px] md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[24px] md:w-[460px]'
            : cn('left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[24px] w-[calc(100vw-24px)]', wide ? 'max-w-[680px]' : 'max-w-[460px]'))}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <D.Title className="serif text-[26px] font-medium tracking-[-0.02em]">{title}</D.Title>
              {description ? <D.Description className="text-[15px] text-ink-2 leading-relaxed">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
            </div>
            <D.Close aria-label="Close" className="size-11 -mr-2 -mt-2 grid place-items-center rounded-full text-ink-3 hover:text-ink"><X size={20} aria-hidden="true" /></D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
