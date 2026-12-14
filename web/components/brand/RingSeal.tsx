import {sealGeometry, ringStyle} from '@/lib/seal';
import {cn} from '@/lib/cn';

export interface RingSealProps {
  datasetId: string;
  /** Observations per revision, oldest first. Empty = unavailable. */
  revisions: number[][];
  /** Pinned revision (1-based); null pins nothing (latest shown in full ink). */
  pinned?: number | null;
  size?: number;
  /** "paper" draws in record ink (on a Result Record); "page" draws in page ink. */
  tone?: 'paper' | 'page';
  /** Draw rings outward on mount. */
  draw?: boolean;
  /** Pulse rings in sequence, as a scan, while a replay runs. */
  scanning?: boolean;
  className?: string;
  title?: string;
}

/** Deterministic growth-ring seal drawn from a dataset's real observations. */
export function RingSeal({datasetId, revisions, pinned = null, size = 176, tone = 'paper', draw = false, scanning = false, className, title}: RingSealProps) {
  const ink = tone === 'paper' ? 'var(--record-ink)' : 'var(--ink)';
  const accent = tone === 'paper' ? 'var(--record-accent)' : 'var(--accent)';
  if (!revisions.length || revisions.every(r => !r.length)) {
    return (
      <svg width={size} height={size} viewBox="0 0 200 200" fill="none" role="img" aria-label="Seal unavailable" className={className}>
        <circle cx="100" cy="100" r="80" stroke={ink} strokeOpacity=".35" strokeDasharray="4 6" strokeWidth="1.4" />
        <text x="100" y="104" textAnchor="middle" fill={ink} fillOpacity=".6" fontFamily="var(--font-plex-mono), monospace" fontSize="12" letterSpacing="1.5">UNAVAILABLE</text>
      </svg>
    );
  }
  const {rings} = sealGeometry(datasetId, revisions);
  const label = title ?? `Growth-ring seal of ${datasetId}: ${revisions.length} revision${revisions.length === 1 ? '' : 's'}, ${rings.length} observations${pinned ? `, pinned to v${pinned}` : ''}`;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" role="img" aria-label={label} className={cn('shrink-0', className)}>
      {rings.map(ring => {
        const s = ringStyle(ring, pinned, rings.length);
        const dashed = s.dashed;
        return (
          <path key={ring.index} d={ring.d}
            stroke={s.accent ? accent : ink} strokeOpacity={s.accent ? 1 : s.opacity} strokeWidth={s.width}
            strokeDasharray={dashed ? '2 3' : draw ? '1' : undefined}
            pathLength={draw && !dashed ? 1 : undefined}
            className={cn(draw && !dashed && 'ring-draw', scanning && 'ring-scan')}
            style={{
              ...(draw && !dashed ? {['--len' as string]: 1, animationDelay: `${ring.index * 40}ms`} : {}),
              ...(scanning ? {animationDelay: `${ring.index * 60}ms`} : {}),
            }} />
        );
      })}
      <circle cx="100" cy="100" r="5" fill={ink} />
    </svg>
  );
}
