'use client';
import {useRef, type ReactNode} from 'react';
import {motion} from 'motion/react';
import {cn} from '@/lib/cn';

export interface SegmentOption<T extends string> { value: T; label: ReactNode; sub?: ReactNode; tone?: 'accent' | 'fork'; disabled?: boolean }

/** role=radiogroup with arrow-key movement; the thumb slides between options. */
export function Segmented<T extends string>({options, value, onChange, label, layoutId, size = 'md', className}:
  {options: SegmentOption<T>[]; value: T; onChange: (v: T) => void; label: string; layoutId: string; size?: 'md' | 'card'; className?: string}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKey(e: React.KeyboardEvent, index: number) {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    let next = index;
    for (let i = 0; i < options.length; i++) {
      next = (next + dir + options.length) % options.length;
      if (!options[next].disabled) break;
    }
    onChange(options[next].value);
    refs.current[next]?.focus();
  }
  const card = size === 'card';
  return (
    <div role="radiogroup" aria-label={label} className={cn(card ? 'grid gap-2' : 'inline-flex p-1 rounded-full bg-surface-2 border border-line', className)}
      style={card ? {gridTemplateColumns: `repeat(${Math.min(options.length, 2)}, minmax(0, 1fr))`} : undefined}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button key={o.value} ref={el => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
            disabled={o.disabled} onClick={() => onChange(o.value)} onKeyDown={e => onKey(e, i)}
            className={cn('relative text-left transition-colors duration-200',
              card ? 'rounded-[14px] border px-4 py-3.5 flex flex-col gap-1 min-h-11' : 'rounded-full px-4 h-9 text-sm font-semibold',
              card && (on ? (o.tone === 'fork' ? 'border-fork bg-fork-soft' : 'border-accent bg-accent-soft') : 'border-line bg-surface hover:border-line-strong'),
              !card && (on ? 'text-ink' : 'text-ink-3 hover:text-ink'))}>
            {!card && on && <motion.span layoutId={layoutId} transition={{duration: 0.2}} className="absolute inset-0 rounded-full bg-surface border border-line-strong" aria-hidden="true" />}
            <span className={cn('relative flex items-center gap-2', card && 'font-bold')}>{o.label}</span>
            {o.sub && <span className="relative font-mono text-[12px] text-ink-2">{o.sub}</span>}
          </button>
        );
      })}
    </div>
  );
}
