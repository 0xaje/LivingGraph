import {formatMilli} from '@/lib/format';
import {networkFor} from '@/lib/network';
import type {BadgeData} from '@/lib/data/badge';

/**
 * "Reproducible · payrolls-mean v1 · 48.666 ✓", linking to the record; "Not verified" if replay fails.
 * A living citation: when the data was revised after the record, it says what the same method gives now.
 */
export function Badge({data, href, theme = 'dark', compact = false}: {data: BadgeData; href: string; theme?: 'light' | 'dark'; compact?: boolean}) {
  const dark = theme === 'dark';
  const colors = dark ? {bg: '#14151A', ink: '#F2EFE8', ink2: '#B4B0BD', ok: '#6FE3B8', bad: '#F2C14E', line: 'rgba(255,255,255,.14)'}
    : {bg: '#FFFFFF', ink: '#15131C', ink2: '#4F4B5C', ok: '#0E7A55', bad: '#8A5A00', line: 'rgba(21,19,28,.18)'};
  const net = networkFor(data.chain);
  const tone = data.verified ? colors.ok : colors.bad;
  return (
    <a href={href} target="_top" style={{display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px', maxWidth: '100%', padding: compact ? '6px 12px' : '12px 18px', borderRadius: compact ? 999 : 22,
      background: colors.bg, color: colors.ink, border: `1px solid ${colors.line}`, textDecoration: 'none', fontFamily: 'var(--font-plex-mono), monospace', fontSize: compact ? 12 : 13}}>
      <span aria-hidden="true" style={{width: 8, height: 8, borderRadius: 99, background: tone}} />
      <span style={{color: tone, fontWeight: 600}}>{data.verified ? 'Reproducible' : 'Not verified'}</span>
      <span style={{color: colors.ink2}}>·</span>
      <span>{data.method}{data.version != null ? ` v${data.version}` : ''}</span>
      <span style={{color: colors.ink2}}>·</span>
      <span style={{fontWeight: 600}}>{data.milli != null ? formatMilli(data.milli) : '—'}</span>
      {data.verified && <span aria-hidden="true" style={{color: tone}}>✓</span>}
      {data.drift && <span style={{flexBasis: compact ? 'auto' : '100%', color: colors.bad, fontSize: compact ? 11 : 12}}>Data revised · v{data.drift.latest} gives {formatMilli(data.drift.current)}</span>}
      {!compact && net.kind !== 'mainnet' && <span style={{color: colors.ink2, fontSize: 11}}>{net.dataLabel}</span>}
    </a>
  );
}
