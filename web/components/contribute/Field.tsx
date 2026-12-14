'use client';
import type {ReactNode} from 'react';
import {AlertCircle} from 'lucide-react';
import {cn} from '@/lib/cn';

const control = 'w-full rounded-xl border bg-surface px-3.5 text-ink placeholder:text-ink-3 transition-colors';

/** Label above, hint below, error in danger with an icon and text. */
export function Field({id, label, hint, error, touched, children, help}:
  {id: string; label: string; hint?: ReactNode; error?: string; touched?: boolean; children: (props: {id: string; 'aria-invalid': boolean; 'aria-describedby': string; className: string}) => ReactNode; help?: ReactNode}) {
  const show = Boolean(error && touched);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] font-semibold flex items-center gap-1.5">{label}{help}</label>
      {children({id, 'aria-invalid': show, 'aria-describedby': `${id}-note`,
        className: cn(control, show ? 'border-danger' : 'border-line-strong hover:border-ink-3')})}
      <p id={`${id}-note`} className={cn('text-[13px] leading-snug flex gap-1.5', show ? 'text-danger' : 'text-ink-3')}>
        {show && <AlertCircle size={15} className="shrink-0 mt-px" aria-hidden="true" />}{show ? error : hint}
      </p>
    </div>
  );
}
