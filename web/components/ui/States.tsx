import Link from 'next/link';
import type {ReactNode} from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';
import {buttonClass} from './Button';
import {cn} from '@/lib/cn';

/** Dashed single ring + one sentence + one action. */
export function EmptyState({title, body, action, secondary, className}: {title: string; body?: ReactNode; action?: {href: string; label: string}; secondary?: {href: string; label: string}; className?: string}) {
  return (
    <div className={cn('rounded-[22px] border border-dashed border-line-strong bg-surface/50 px-6 py-12 flex flex-col items-center text-center gap-4', className)}>
      <svg width="88" height="88" viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <circle cx="44" cy="44" r="36" stroke="var(--ink-3)" strokeDasharray="4 6" strokeWidth="1.4" />
        <circle cx="44" cy="44" r="3" fill="var(--ink-3)" />
      </svg>
      <h3 className="serif text-2xl font-medium">{title}</h3>
      {body && <p className="text-[15px] text-ink-2 max-w-[440px] leading-relaxed">{body}</p>}
      {(action || secondary) && (
        <div className="flex flex-wrap gap-3 justify-center mt-1">
          {action && <Link href={action.href} className={buttonClass('primary')}>{action.label}</Link>}
          {secondary && <Link href={secondary.href} className={buttonClass('secondary')}>{secondary.label}</Link>}
        </div>
      )}
    </div>
  );
}

/** Plain reason + what to do + retry. */
export function ErrorState({title, reason, next, retryHref, children}: {title: string; reason: ReactNode; next?: ReactNode; retryHref?: string; children?: ReactNode}) {
  return (
    <div role="alert" className="rounded-[22px] border border-danger/35 bg-danger-soft p-6 sm:p-8 flex flex-col gap-3">
      <h2 className="flex items-center gap-2.5 font-bold text-lg"><AlertTriangle size={20} className="text-danger" aria-hidden="true" />{title}</h2>
      <p className="text-[15px] text-ink-2 leading-relaxed">{reason}</p>
      {next && <p className="text-[15px] leading-relaxed">{next}</p>}
      {retryHref && <Link href={retryHref} className={buttonClass('secondary', 'md', 'self-start mt-1')}><RotateCcw size={16} aria-hidden="true" />Try again</Link>}
      {children}
    </div>
  );
}

export function Banner({tone = 'warning', children}: {tone?: 'warning' | 'info' | 'danger'; children: ReactNode}) {
  return (
    <div role="status" className={cn('rounded-2xl border px-4 py-3 text-[14px] flex gap-2.5 items-start',
      tone === 'warning' && 'border-warning/40 bg-warning-soft', tone === 'info' && 'border-accent/30 bg-accent-soft', tone === 'danger' && 'border-danger/40 bg-danger-soft')}>
      <AlertTriangle size={17} className={cn('shrink-0 mt-0.5', tone === 'warning' ? 'text-warning' : tone === 'danger' ? 'text-danger' : 'text-accent')} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
