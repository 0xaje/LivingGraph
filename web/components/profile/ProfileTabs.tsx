'use client';
import Link from 'next/link';
import type {ReactNode} from 'react';
import {Tabs} from 'radix-ui';
import {GitFork} from 'lucide-react';
import type {Profile} from '@/lib/data/library';
import {RingSeal} from '@/components/brand/RingSeal';
import {ResultRecord} from '@/components/record/ResultRecord';
import {EmptyState} from '@/components/ui/States';
import {cn} from '@/lib/cn';

export interface ExtraTab { value: string; label: string; count: number; content: ReactNode }

/** Datasets, Methods, Runs (and, on /me, Drafts and Pending). Each empty tab offers one action. */
export function ProfileTabs({p, extra = [], own = false}: {p: Profile; extra?: ExtraTab[]; own?: boolean}) {
  const tabs = [
    {value: 'datasets', label: 'Datasets', count: p.datasets.length},
    {value: 'methods', label: 'Methods', count: p.methods.length},
    {value: 'runs', label: 'Runs', count: p.runs.length},
    ...extra.map(e => ({value: e.value, label: e.label, count: e.count})),
  ];
  const first = tabs.find(t => t.count > 0)?.value ?? 'datasets';
  const who = own ? 'You have' : 'This address has';
  return (
    <Tabs.Root defaultValue={first} className="flex flex-col gap-6">
      <Tabs.List aria-label="Objects" className="flex flex-wrap gap-1 border-b border-line">
        {tabs.map(t => (
          <Tabs.Trigger key={t.value} value={t.value}
            className="h-11 px-4 -mb-px border-b-2 border-transparent text-[14.5px] font-semibold text-ink-2 hover:text-ink data-[state=active]:text-ink data-[state=active]:border-accent inline-flex items-center gap-2">
            {t.label}<span className="font-mono text-[12px] text-ink-3">{t.count}</span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="datasets">
        {p.datasets.length === 0 ? <EmptyState title={`${who} no datasets`} action={{href: '/contribute?action=publish', label: 'Publish a dataset'}} /> : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.datasets.map(d => (
              <li key={d.id}>
                <Link href={`/d/${p.chain}/${d.id}`} className="h-full rounded-[22px] border border-line bg-surface p-5 flex items-center gap-4 hover:border-ink-3 transition-colors">
                  <RingSeal datasetId={d.id} revisions={d.series} pinned={d.latest} size={72} tone="page" className="shrink-0" />
                  <span className="flex flex-col gap-1 min-w-0"><span className="font-mono font-semibold truncate">{d.id}</span><span className="text-[13px] text-ink-3">{d.latest} revision{d.latest === 1 ? '' : 's'}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Tabs.Content>
      <Tabs.Content value="methods">
        {p.methods.length === 0 ? <EmptyState title={`${who} no methods`} action={{href: '/contribute?action=create', label: 'Create a method'}} /> : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.methods.map(m => (
              <li key={m.kind + m.id}>
                <Link href={m.kind === 'model' ? `/m/${p.chain}/${m.id}` : `/c/${p.chain}/${m.id}`}
                  className={cn('h-full rounded-[22px] border bg-surface p-5 flex flex-col gap-1.5 hover:border-ink-3 transition-colors', m.parent ? 'border-fork/45' : 'border-line')}>
                  <span className="flex items-center gap-1.5 font-mono font-semibold">{m.parent && <GitFork size={14} className="text-fork" aria-hidden="true" />}{m.id}</span>
                  <span className="text-[13px] text-ink-2">{m.what} · reads {m.dataset}</span>
                  {m.parent && <span className="text-[12.5px] text-fork">fork of {m.parent}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Tabs.Content>
      <Tabs.Content value="runs">
        {p.runs.length === 0 ? <EmptyState title={`${who} not recorded a run`} action={{href: '/contribute?action=record', label: 'Record a run'}} /> : (
          <ul className="grid gap-x-5 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
            {p.runs.map(r => (
              <li key={r.kind + r.id}>
                <ResultRecord variant="card" stamp={false} href={r.kind === 'run' ? `/r/${p.chain}/${r.id}` : `/cr/${p.chain}/${r.id}`}
                  state={r.replay === 'match' ? 'match' : r.replay === 'mismatch' ? 'mismatch' : 'recorded'}
                  data={{kind: r.kind, id: r.id, chain: p.chain, dataset: r.dataset, method: r.method, methodLabel: r.methodLabel, milli: r.milli, formula: r.formula,
                    pinned: r.version, revisions: p.revisions[r.dataset] ?? [], runner: r.runner, block: r.block, isFork: r.isFork}} />
              </li>
            ))}
          </ul>
        )}
      </Tabs.Content>
      {extra.map(e => <Tabs.Content key={e.value} value={e.value}>{e.content}</Tabs.Content>)}
    </Tabs.Root>
  );
}
