import {fnv1a} from '@/lib/seal';

/** A tiny deterministic ring glyph for an address; decorative, the address text is always beside it. */
export function Identicon({address, size = 22}: {address: string; size?: number}) {
  const h = fnv1a(address);
  const rings = 2 + (h % 3);
  const hue = h % 360;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill={`hsl(${hue} 55% 55% / .18)`} />
      {Array.from({length: rings}, (_, i) => <circle key={i} cx="12" cy="12" r={3 + i * 2.6} fill="none" stroke={`hsl(${hue} 60% 62%)`} strokeWidth="1.2" strokeOpacity={0.4 + i * 0.15} />)}
      <circle cx="12" cy="12" r="1.8" fill={`hsl(${hue} 60% 62%)`} />
    </svg>
  );
}
