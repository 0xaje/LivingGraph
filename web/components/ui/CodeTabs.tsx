'use client';
import {Tabs} from 'radix-ui';
import {CopyButton} from './CopyButton';

export function CodeTabs({items}: {items: {label: string; html: string; code: string}[]}) {
  return (
    <Tabs.Root defaultValue={items[0]?.label} className="rounded-[18px] border border-line bg-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-line pl-2 pr-2">
        <Tabs.List aria-label="Language" className="flex">
          {items.map(i => (
            <Tabs.Trigger key={i.label} value={i.label} className="h-12 px-3 font-mono text-[12px] text-ink-3 data-[state=active]:text-ink data-[state=active]:shadow-[inset_0_-2px_0_var(--accent)]">{i.label}</Tabs.Trigger>
          ))}
        </Tabs.List>
      </div>
      {items.map(i => (
        <Tabs.Content key={i.label} value={i.label} className="relative">
          <CopyButton value={i.code} label={`Copy ${i.label}`} className="absolute right-2 top-2" />
          <div tabIndex={0} role="region" aria-label={`${i.label} code`} className="scrollbox px-5 py-4 pr-14 font-mono text-[13px] leading-[1.75] [&_pre]:!bg-transparent" dangerouslySetInnerHTML={{__html: i.html}} />
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
