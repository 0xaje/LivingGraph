'use client';
import {Accordion as A} from 'radix-ui';
import {Plus} from 'lucide-react';
import type {ReactNode} from 'react';

export function Accordion({items, defaultValue = 'item-0'}: {items: {q: string; a: ReactNode}[]; defaultValue?: string}) {
  return (
    <A.Root type="single" collapsible defaultValue={defaultValue} className="flex flex-col border-t border-line">
      {items.map((item, i) => (
        <A.Item key={i} value={`item-${i}`} className="border-b border-line">
          <A.Header asChild><h3>
            <A.Trigger className="group w-full flex items-center justify-between gap-6 py-6 text-left text-lg sm:text-xl font-semibold min-h-11">
              {item.q}
              <Plus size={22} aria-hidden="true" className="shrink-0 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-45" />
            </A.Trigger>
          </h3></A.Header>
          <A.Content className="overflow-hidden data-[state=closed]:hidden">
            <div className="pb-6 pr-10 text-[16px] leading-[1.65] text-ink-2 max-w-[760px]">{item.a}</div>
          </A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}
