'use client';
import {useCallback, useEffect, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import type {IndexStatus, Ready} from '@/lib/gno/types';
import {networkFor} from '@/lib/network';
import {timeAgo} from '@/lib/format';
import {Button} from '@/components/ui/Button';
import {cn} from '@/lib/cn';

interface Sample { at: number; ms: number; ok: boolean; ready: Ready | null; index: IndexStatus | null }

/** Live network, latency, block height, realm health and the last successful read. Polls every 15 s. */
export function StatusBoard({chain}: {chain: string | null}) {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [now, setNow] = useState(Date.now());
  const sample = useCallback(async () => {
    const t0 = performance.now();
    let ready: Ready | null = null, index: IndexStatus | null = null, ok = false;
    try {
      const r = await fetch('/api/readyz', {cache: 'no-store', signal: AbortSignal.timeout(10000)});
      ready = await r.json().catch(() => null);
      ok = r.ok || ready?.status === 'index-not-current';
      const i = await fetch('/api/index/status', {cache: 'no-store', signal: AbortSignal.timeout(10000)});
      index = i.ok ? await i.json() : null;
    } catch {}
    const ms = Math.round(performance.now() - t0);
    setSamples(s => [...s.slice(-19), {at: Date.now(), ms, ok, ready, index}]);
  }, []);
  useEffect(() => {
    void sample();
    const a = setInterval(sample, 15000), b = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [sample]);

  const last = samples[samples.length - 1];
  const lastOk = [...samples].reverse().find(s => s.ok);
  const net = chain ? networkFor(chain) : null;
  const ms = last?.ms ?? null;
  const tone = !last ? 'text-ink-3' : !last.ok ? 'text-danger' : ms! < 400 ? 'text-verified' : ms! < 1200 ? 'text-warning' : 'text-danger';
  const realmsOk = last?.ready ? last.ready.status !== 'realms-unavailable' : null;
  const index = last?.index ?? last?.ready?.index ?? null;
  const max = Math.max(1500, ...samples.map(s => s.ms));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Tile label="Network" value={net?.name ?? 'Unknown'} sub={chain ? `${chain}${net && net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''}` : 'The read service did not report a chain'} />
        <Tile label="Latest block" value={last?.ready?.height != null ? last.ready.height.toLocaleString('en-US') : '—'} sub={lastOk ? `Last successful read ${timeAgo(lastOk.at, now)}` : 'No successful read yet'} />
        <div className="rounded-[22px] border border-line bg-surface p-5 flex flex-col gap-3">
          <span className="eyebrow text-ink-3">Read latency, from your browser</span>
          <span className={cn('serif tabular text-[44px] leading-none', tone)}>{ms == null ? '—' : `${ms} ms`}</span>
          <svg viewBox="0 0 200 40" className="w-full h-10" role="img" aria-label={`Latency over the last ${samples.length} reads: ${samples.map(s => s.ms).join(', ')} ms`}>
            {samples.map((s, i) => {
              const h = Math.max(2, (s.ms / max) * 38);
              return <rect key={s.at} x={i * 10 + 1} y={40 - h} width="7" height={h} rx="2" fill={s.ok ? 'var(--accent)' : 'var(--danger)'} opacity={i === samples.length - 1 ? 1 : 0.5} />;
            })}
          </svg>
        </div>
        <div className="rounded-[22px] border border-line bg-surface p-5 flex flex-col gap-3">
          <span className="eyebrow text-ink-3">Realm reads</span>
          <span className={cn('serif text-[32px] leading-tight', realmsOk == null ? 'text-ink-3' : realmsOk ? 'text-verified' : 'text-danger')}>
            {realmsOk == null ? 'Checking…' : realmsOk ? 'Healthy' : 'Unavailable'}</span>
          <span className="text-[13.5px] text-ink-2">{realmsOk === false ? 'The configured realms did not answer. Records cannot be read or replayed right now.' : 'Dataset, model and compute realms answer reads at the latest block.'}</span>
        </div>
      </div>
      <div className="rounded-[22px] border border-line bg-surface p-5 flex flex-col gap-2">
        <span className="eyebrow text-ink-3">Evidence index</span>
        <p className="text-[16px]"><strong className="text-ink">{indexLabel(index?.state)}</strong>
          {last?.ready && <> · {last.ready.status === 'ready' ? 'service ready' : last.ready.status === 'index-not-current' ? 'outside the readiness budget' : 'realms unavailable'}</>}
          {index?.indexedThrough != null && <> · indexed through block {index.indexedThrough.toLocaleString('en-US')}</>}
          {index?.lag != null && <> · {index.lag === 0 ? 'no lag' : `${index.lag} block${index.lag === 1 ? '' : 's'} behind`}</>}
          {index?.checkedAt && <> · checked {timeAgo(index.checkedAt, now)}</>}</p>
        <p className="text-[13.5px] text-ink-3">The index supplies block heights, transaction links and discovery. While it catches up, a missing entry is not proof of absence.</p>
      </div>
      <div><Button variant="secondary" onClick={() => void sample()} icon={<RotateCcw size={16} aria-hidden="true" />}>Check now</Button></div>
    </div>
  );
}

/** Plain words for the read service's index states (sdk/index-store.mjs). */
function indexLabel(state: string | undefined) {
  switch (state) {
    case 'current': return 'Current';
    case 'catching-up': return 'Catching up';
    case 'degraded': return 'Degraded: the node did not answer, serving saved evidence';
    case 'starting': return 'Starting';
    case 'waiting-for-start': return 'Waiting for the first deployment block';
    case 'disabled': return 'Not configured on this server';
    default: return 'Unknown';
  }
}

function Tile({label, value, sub}: {label: string; value: string; sub: string}) {
  return (
    <div className="rounded-[22px] border border-line bg-surface p-5 flex flex-col gap-2">
      <span className="eyebrow text-ink-3">{label}</span>
      <span className="serif text-[32px] leading-tight text-ink">{value}</span>
      <span className="text-[13.5px] text-ink-2">{sub}</span>
    </div>
  );
}
