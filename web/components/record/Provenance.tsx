import Link from 'next/link';
import type {ReactNode} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {CopyButton} from '@/components/ui/CopyButton';
import {cn} from '@/lib/cn';

export interface ProvenanceStep { kind: 'dataset' | 'revision' | 'method' | 'run' | 'input'; label: ReactNode; title: ReactNode; detail: ReactNode; href?: string; digest?: string | null; fork?: boolean }

const glyph = (kind: ProvenanceStep['kind'], fork?: boolean) => {
  const stroke = fork ? 'var(--fork)' : kind === 'method' ? 'var(--accent)' : kind === 'run' ? 'var(--ink-2)' : 'var(--verified)';
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      {(kind === 'dataset' || kind === 'revision' || kind === 'input') && <circle cx="9" cy="9" r={kind === 'revision' ? 6 : 5} fill="none" stroke={stroke} strokeWidth="1.6" strokeDasharray={kind === 'revision' ? '0' : undefined} />}
      {kind === 'method' && <path d="M9 3l6 6-6 6-6-6z" fill="none" stroke={stroke} strokeWidth="1.6" strokeDasharray={fork ? '3 2' : undefined} />}
      {kind === 'run' && <rect x="3.5" y="3.5" width="11" height="11" rx="2.5" fill="none" stroke={stroke} strokeWidth="1.6" />}
    </svg>
  );
};

/** "Where this number came from": each line links to its own record, connected by the strand. */
export function Provenance({steps}: {steps: ProvenanceStep[]}) {
  return (
    <ol className="relative flex flex-col">
      <span aria-hidden="true" className="absolute left-[21px] top-6 bottom-6 w-[1.6px] bg-line-strong" />
      {steps.map((s, i) => {
        const body = (
          <div className={cn('relative flex gap-4 py-4 pl-2 pr-3 rounded-2xl transition-colors', s.href && 'hover:bg-surface-2 focus-within:bg-surface-2')}>
            <span className="relative z-[1] grid place-items-center size-[26px] rounded-full bg-bg border border-line shrink-0">{glyph(s.kind, s.fork)}</span>
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <span className="eyebrow text-ink-3 relative z-[2] self-start">{s.label}</span>
              <span className="font-semibold text-[16px] flex items-center gap-2 flex-wrap">
                {s.href ? <Link href={s.href} className="after:absolute after:inset-0 after:rounded-2xl inline-flex items-center gap-2">{s.title}<ArrowUpRight size={15} className="text-ink-3" aria-hidden="true" /></Link> : s.title}
              </span>
              <span className="relative z-[1] text-[14px] text-ink-2 leading-relaxed [&_a]:relative [&_a]:z-[2] [&_button]:relative [&_button]:z-[2]">{s.detail}</span>
            </div>
          </div>
        );
        return (
          <li key={i} className="flex flex-col">
            {body}
            {s.digest && (
              <div className="ml-[50px] -mt-2 mb-2 flex items-center gap-1 font-mono text-[11.5px] text-ink-3 min-w-0">
                <span className="shrink-0">SHA-256</span><span className="truncate" title={s.digest}>{s.digest}</span>
                <CopyButton value={s.digest} label="Copy input digest" className="!min-h-9 !min-w-9" />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
