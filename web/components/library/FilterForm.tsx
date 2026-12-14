'use client';
import {useRouter} from 'next/navigation';
import type {ReactNode} from 'react';

/** A plain GET form that applies itself on change. Without JavaScript the Apply button does the same. */
export function FilterForm({action, children, label}: {action: string; children: ReactNode; label: string}) {
  const router = useRouter();
  return (
    <form method="get" action={action} aria-label={label} className="flex flex-wrap items-end gap-3"
      onChange={e => {
        const form = e.currentTarget;
        const params = new URLSearchParams();
        for (const [k, v] of new FormData(form)) if (typeof v === 'string' && v) params.set(k, v);
        router.replace(`${action}${params.size ? '?' + params : ''}`, {scroll: false});
      }}>
      {children}
      <noscript><button type="submit" className="h-11 px-4 rounded-full border border-line-strong font-semibold">Apply</button></noscript>
    </form>
  );
}

export function SelectField({name, label, value, options}: {name: string; label: string; value: string; options: {value: string; label: string}[]}) {
  return (
    <label className="flex flex-col gap-1.5 text-[12px] font-semibold text-ink-2 min-w-0 max-sm:flex-1 max-sm:basis-[140px]">
      <span className="eyebrow !text-[10px]">{label}</span>
      <select name={name} defaultValue={value}
        className="h-11 w-full sm:w-auto sm:min-w-[150px] rounded-xl border border-line-strong bg-surface px-3 text-[14px] text-ink font-medium focus-visible:outline-2 focus-visible:outline-accent">
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
