import Link from 'next/link';
import type {ComponentProps, ReactNode} from 'react';
import {Loader2} from 'lucide-react';
import {cn} from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ink';
type Size = 'md' | 'lg' | 'sm';

const styles: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink font-bold hover:brightness-110',
  secondary: 'bg-surface-2 border border-line-strong text-ink font-semibold hover:border-ink-3',
  ghost: 'text-ink-2 hover:text-ink hover:bg-surface-2 font-semibold',
  danger: 'bg-danger text-white font-semibold hover:brightness-110',
  ink: 'bg-ink text-bg font-semibold hover:opacity-90',
};
const sizes: Record<Size, string> = {
  sm: 'h-11 px-4 text-sm gap-2',
  md: 'h-11 px-5 text-[15px] gap-2',
  lg: 'h-[52px] px-[26px] text-base gap-2.5',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn('inline-flex items-center justify-center rounded-full whitespace-nowrap select-none transition-[filter,background-color,border-color,opacity,transform] duration-[120ms] active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none aria-disabled:opacity-50 aria-disabled:pointer-events-none',
    styles[variant], sizes[size], className);
}

export function Button({variant = 'primary', size = 'md', busy, icon, children, className, ...props}:
  ComponentProps<'button'> & {variant?: Variant; size?: Size; busy?: boolean; icon?: ReactNode}) {
  return (
    <button type="button" {...props} aria-busy={busy || undefined} disabled={props.disabled || busy} className={buttonClass(variant, size, className)}>
      {busy ? <Loader2 size={18} className="spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({variant = 'primary', size = 'md', icon, iconRight, children, className, ...props}:
  ComponentProps<typeof Link> & {variant?: Variant; size?: Size; icon?: ReactNode; iconRight?: ReactNode}) {
  return <Link {...props} className={buttonClass(variant, size, className)}>{icon}{children}{iconRight}</Link>;
}

export function IconButton({label, children, className, ...props}: ComponentProps<'button'> & {label: string}) {
  return (
    <button type="button" aria-label={label} title={label} {...props}
      className={cn('inline-grid place-items-center size-11 rounded-full border border-line text-ink-2 hover:text-ink hover:border-line-strong transition-colors duration-[120ms]', className)}>
      {children}
    </button>
  );
}
