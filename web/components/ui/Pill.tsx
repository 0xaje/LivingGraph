import type {ReactNode} from 'react';
import {cn} from '@/lib/cn';

export type Tone = 'neutral' | 'accent' | 'fork' | 'verified' | 'danger' | 'warning';
const tones: Record<Tone, string> = {
  neutral: 'border-line-strong text-ink-2',
  accent: 'border-accent/40 text-accent bg-accent-soft',
  fork: 'border-fork/45 text-fork',
  verified: 'border-verified/45 text-verified bg-verified-soft',
  danger: 'border-danger/45 text-danger bg-danger-soft',
  warning: 'border-warning/45 text-warning',
};

/** Status and label pills always carry words; colour is never the only signal. */
export function Pill({tone = 'neutral', children, className, icon}: {tone?: Tone; children: ReactNode; className?: string; icon?: ReactNode}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[.08em] px-2.5 py-1 rounded-full border whitespace-nowrap', tones[tone], className)}>
      {icon}{children}
    </span>
  );
}

export function Eyebrow({children, rule = false, className}: {children: ReactNode; rule?: boolean; className?: string}) {
  return (
    <div className={cn('eyebrow text-ink-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0 [overflow-wrap:anywhere]', className)}>
      {rule && <span aria-hidden="true" className="w-6 h-px bg-accent" />}
      {children}
    </div>
  );
}

/** A section heading with exactly one italic "feeling" phrase. */
export function SectionHeading({eyebrow, plain, italic, italicTone = 'muted', as: As = 'h2', className, size = 'section'}:
  {eyebrow?: ReactNode; plain: string; italic: string; italicTone?: 'muted' | 'accent'; as?: 'h1' | 'h2'; className?: string; size?: 'section' | 'page' | 'mega'}) {
  const sizes = {mega: 'text-[50px] sm:text-[72px] lg:text-[92px]', page: 'text-[40px] sm:text-[52px] lg:text-[64px]', section: 'text-[38px] sm:text-[52px] lg:text-[68px]'};
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <As className={cn('display', sizes[size])}>
        {plain} <em className={cn('font-normal', italicTone === 'accent' ? 'text-accent' : 'text-ink-2')}>{italic}</em>
      </As>
    </div>
  );
}

export function Kbd({children}: {children: ReactNode}) {
  return <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded-md border border-line-strong text-ink-3">{children}</kbd>;
}
