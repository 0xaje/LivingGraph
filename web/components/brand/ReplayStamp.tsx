'use client';
import {useId} from 'react';
import {cn} from '@/lib/cn';

/** The replay stamp. Render it only after the realm returned matches=true for this run on this chain. */
export function ReplayStamp({size = 120, tone = 'paper', land = true, delay = 0, className, label = 'Replayed in Gno: match'}:
  {size?: number; tone?: 'paper' | 'surface'; land?: boolean; delay?: number; className?: string; label?: string}) {
  const id = useId().replace(/:/g, '');
  const stroke = tone === 'paper' ? '#0E7A55' : 'var(--verified)';
  const fill = tone === 'paper' ? '#E6F5EE' : 'var(--surface)';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label}
      className={cn('rounded-full', land ? 'stamp-land' : 'rotate-[-9deg]', className)} style={land ? {animationDelay: `${delay}ms`} : undefined}>
      <defs><path id={`stamp-${id}`} d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
      <circle cx="60" cy="60" r="57" fill={fill} stroke={stroke} strokeWidth="2" />
      <circle cx="60" cy="60" r="33" fill="none" stroke={stroke} strokeWidth="1.5" />
      <text fontFamily="var(--font-plex-mono), monospace" fontSize="8.6" letterSpacing="2" fill={stroke} fontWeight="600">
        <textPath href={`#stamp-${id}`}>REPLAYED IN GNO · MATCH · REPLAYED IN GNO · MATCH · </textPath>
      </text>
      <path d="M45 61 L55 71 L76 49" fill="none" stroke={stroke} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
