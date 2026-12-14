'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {GitFork} from 'lucide-react';
import {ResultRecord, type RecordData, type RecordState} from '@/components/record/ResultRecord';
import {readClient} from '@/lib/gno/client';
import type {Replay} from '@/lib/gno/types';
import {formatMilli} from '@/lib/format';
import {useNetwork} from '@/components/site/NetworkProvider';

/** The record stack. The stamp lands 600 ms after the realm replay of the featured run resolves as a match. */
export function HeroRecord({data, latest, fork}: {data: RecordData; latest: {id: number; milli: number; revision: number} | null; fork: {method: string; milli: number; revision: number; href: string} | null}) {
  const [state, setState] = useState<RecordState>('recorded');
  const [replayMilli, setReplayMilli] = useState<number | null>(null);
  const {report} = useNetwork();
  useEffect(() => {
    let live = true;
    if (data.id == null) return;
    readClient<Replay>(`/api/replay?id=${data.id}`).then(r => {
      if (!live) return;
      if (!r.ok) { setState('recorded'); return; }
      report(null);
      setReplayMilli(r.data.milli);
      setState(r.data.matches && r.data.milli === data.milli ? 'match' : 'mismatch');
    });
    return () => { live = false; };
  }, [data.id, data.milli, report]);
  return (
    <div className="relative min-h-[420px] sm:min-h-[480px]">
      {latest && (
        <Link href={`/r/${data.chain}/${latest.id}`} aria-label={`Run ${latest.id}, latest: ${formatMilli(latest.milli)} on v${latest.revision}`}
          className="absolute right-0 top-1.5 w-[min(400px,86%)] h-[230px] sm:h-[250px] rounded-[22px] bg-surface-2 border border-line rotate-[4deg] p-6 flex flex-col justify-between hover:border-line-strong transition-colors">
          <span className="eyebrow flex justify-between text-ink-2"><span>Run {latest.id} · latest</span><span className="text-ink-3">v{latest.revision}</span></span>
          <span className="serif tabular text-[54px] font-medium tracking-[-0.03em]">{formatMilli(latest.milli)}</span>
        </Link>
      )}
      <div className="absolute left-0 top-16 w-[min(480px,100%)] rise" style={{animationDelay: '120ms'}}>
        <ResultRecord data={data} state={state} replayMilli={replayMilli} href={`/r/${data.chain}/${data.id}`} drawSeal stampDelay={600} />
      </div>
      {fork && (
        <Link href={fork.href} className="absolute right-1 bottom-0 flex items-center gap-2.5 px-4 py-2.5 rounded-[14px] bg-surface border border-fork/40 hover:border-fork transition-colors min-h-11">
          <GitFork size={18} className="text-fork" aria-hidden="true" />
          <span className="text-[13px] text-ink-2">Fork <span className="font-mono text-ink">{fork.method}</span> on v{fork.revision}</span>
          <span className="serif tabular text-xl text-fork">{formatMilli(fork.milli)}</span>
        </Link>
      )}
      <p role="status" className="sr-only">{state === 'match' ? `Replayed in Gno: ${formatMilli(replayMilli ?? 0)}, matches the record.` : state === 'mismatch' ? 'The replay differs from the record.' : ''}</p>
    </div>
  );
}
