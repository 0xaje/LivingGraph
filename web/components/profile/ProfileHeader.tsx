import type {Profile} from '@/lib/data/library';
import {Identicon} from '@/components/site/Identicon';
import {CopyButton} from '@/components/ui/CopyButton';
import {Eyebrow} from '@/components/ui/Pill';
import {shortAddress, plural} from '@/lib/format';
import {networkFor} from '@/lib/network';

export function ProfileHeader({p, eyebrow}: {p: Profile; eyebrow: string}) {
  const net = networkFor(p.chain);
  return (
    <div className="flex flex-col gap-5">
      <Eyebrow rule>{eyebrow}</Eyebrow>
      <div className="flex flex-wrap items-center gap-5">
        <Identicon address={p.address} size={64} />
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="display text-[44px] sm:text-[56px] font-mono !tracking-[-0.04em] flex items-center gap-2" title={p.address}>
            {shortAddress(p.address)}<CopyButton value={p.address} label="Copy full address" />
          </h1>
          <p className="text-[14.5px] text-ink-2">{net.name}{net.kind !== 'mainnet' ? ` · ${net.dataLabel}` : ''} · {plural(p.datasets.length, 'dataset')} · {plural(p.methods.length, 'method')} · {plural(p.runs.length, 'run')}</p>
        </div>
      </div>
    </div>
  );
}
