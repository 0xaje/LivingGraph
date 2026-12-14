'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {Trash2} from 'lucide-react';
import type {Profile} from '@/lib/data/library';
import {clearDraft, loadDrafts, loadReceipts, type Draft, type TrackedReceipt} from '@/lib/local';
import {useWallet} from '@/components/site/WalletProvider';
import {ProfileHeader} from './ProfileHeader';
import {ProfileTabs} from './ProfileTabs';
import {Button} from '@/components/ui/Button';
import {EmptyState, ErrorState} from '@/components/ui/States';
import {shortHash, timeAgo} from '@/lib/format';

/** My workspace. Needs a connected account; never prompts Adena by itself. */
export function Workspace() {
  const {status, account, openSheet} = useWallet();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [pending, setPending] = useState<TrackedReceipt[]>([]);

  useEffect(() => {
    setDrafts(loadDrafts());
    setPending(loadReceipts().filter(r => r.status === 'submitted' || r.status === 'not-found' || r.status === 'unavailable'));
  }, []);
  useEffect(() => {
    if (!account) { setProfile(null); return; }
    let live = true;
    fetch(`/profile-data/${account.address}`, {cache: 'no-store'}).then(async r => {
      const body = await r.json();
      if (!live) return;
      if (r.ok) setProfile(body); else setError(body.error ?? 'The profile could not be read.');
    }).catch(() => live && setError('The profile could not be read.'));
    return () => { live = false; };
  }, [account]);

  if (status !== 'connected' || !account) {
    return (
      <div className="flex flex-col gap-6 max-w-[640px]">
        <h1 className="display text-[44px] sm:text-[60px]">My workspace</h1>
        <p className="text-[17px] text-ink-2 leading-relaxed">Connect Adena to see your datasets, methods and runs, plus drafts and pending transactions kept in this browser. Reading the rest of LivingGraph never needs a wallet.</p>
        <div className="flex gap-2"><Button size="lg" onClick={openSheet}>Connect Adena</Button><Link href="/receipts" className="h-[52px] px-5 inline-flex items-center font-semibold text-accent">Receipts</Link></div>
        {drafts.length > 0 && <p className="text-[14px] text-ink-3">{drafts.length} draft{drafts.length === 1 ? '' : 's'} saved in this browser. <Link href={`/contribute?action=${drafts[0].action}`} className="link text-accent">Continue</Link></p>}
      </div>
    );
  }
  if (error) return <ErrorState title="Your workspace could not be read" reason={error} retryHref="/me" />;
  if (!profile) return <div aria-busy="true" className="h-64 rounded-[22px] bg-surface animate-pulse" />;

  return (
    <div className="flex flex-col gap-10">
      <ProfileHeader p={profile} eyebrow="My workspace" />
      <ProfileTabs p={profile} own extra={[
        {value: 'drafts', label: 'Drafts', count: drafts.length, content: drafts.length === 0
          ? <EmptyState title="No drafts" body="Forms you start in Contribute are saved here, in this browser only." action={{href: '/contribute', label: 'Contribute'}} />
          : <ul className="flex flex-col divide-y divide-line rounded-[22px] border border-line bg-surface">{drafts.map(d => (
              <li key={d.action} className="flex items-center gap-4 px-5 py-3.5">
                <Link href={`/contribute?action=${d.action}`} className="flex-1 font-semibold link">{d.title}{d.values.id ? ` · ${d.values.id}` : ''}</Link>
                <span className="text-[13px] text-ink-3">{timeAgo(d.at)}</span>
                <button type="button" aria-label={`Delete draft ${d.title}`} onClick={() => { clearDraft(d.action); setDrafts(loadDrafts()); }} className="size-11 grid place-items-center rounded-full text-ink-3 hover:text-danger"><Trash2 size={16} aria-hidden="true" /></button>
              </li>))}</ul>},
        {value: 'pending', label: 'Pending', count: pending.length, content: pending.length === 0
          ? <EmptyState title="Nothing pending" body="Transactions waiting for a block appear here until they land." action={{href: '/receipts', label: 'All receipts'}} />
          : <ul className="flex flex-col divide-y divide-line rounded-[22px] border border-line bg-surface">{pending.map(r => (
              <li key={r.hash} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <Link href={`/tx/${r.chain}/${r.hash}`} className="flex-1 font-semibold link">{r.label}</Link>
                <span className="font-mono text-[12.5px] text-ink-3">{shortHash(r.hash, 8, 6)} · {timeAgo(r.at)}</span>
              </li>))}</ul>},
      ]} />
    </div>
  );
}
