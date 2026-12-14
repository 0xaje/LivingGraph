// Number, address and identifier formatting shared by every surface.

/** Format a milli-unit integer as a three-decimal result: 20000 → "20.000", -1500 → "−1.500". */
export function formatMilli(milli: number, {grouping = true}: {grouping?: boolean} = {}): string {
  if (!Number.isSafeInteger(milli)) return '—';
  const negative = milli < 0;
  const abs = Math.abs(milli);
  const whole = Math.trunc(abs / 1000);
  const frac = String(abs % 1000).padStart(3, '0');
  const wholeText = grouping ? whole.toLocaleString('en-US') : String(whole);
  return (negative ? '−' : '') + wholeText + '.' + frac;
}

/** Signed difference in milli-units, always with a sign: "+12.000", "−4.000", "±0.000". */
export function formatDelta(milli: number): string {
  if (milli === 0) return '±0.000';
  return (milli > 0 ? '+' : '') + formatMilli(milli);
}

export function formatInteger(value: number): string {
  return Number.isFinite(value) ? (value < 0 ? '−' : '') + Math.abs(value).toLocaleString('en-US') : '—';
}

/** g1qzabc…7tx8 style address shortening; the full value belongs in title and copy. */
export function shortAddress(address: string | null | undefined): string {
  if (!address) return '—';
  return address.length > 12 ? `${address.slice(0, 4)}…${address.slice(-4)}` : address;
}

export function shortHash(hash: string | null | undefined, head = 12, tail = 8): string {
  if (!hash) return '—';
  return hash.length > head + tail + 1 ? `${hash.slice(0, head)}…${hash.slice(-tail)}` : hash;
}

/** Zero-padded record number used on the Result Record eyebrow. */
export function recordNumber(id: number): string {
  return '№ ' + String(id).padStart(4, '0');
}

export function plural(count: number, one: string, many = one + 's'): string {
  return `${formatInteger(count)} ${count === 1 ? one : many}`;
}

export function formatValues(values: number[]): string {
  return values.map(v => formatInteger(v)).join(', ');
}

/** Describe the formula behind a classic mean/peak run. */
export function formulaFor(algorithm: 'mean' | 'peak', values: number[]): string {
  return `${algorithm} of ${values.map(v => formatInteger(v)).join(', ')}`;
}

/** Human time-ago for an ISO string or epoch milliseconds. */
export function timeAgo(when: string | number | null | undefined, now = Date.now()): string {
  if (when == null) return 'never';
  const t = typeof when === 'number' ? when : Date.parse(when);
  if (!Number.isFinite(t)) return 'unknown';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s} s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

export function unitLabel(unit: string | null | undefined): string | null {
  if (!unit) return null;
  if (unit === '1') return 'dimensionless';
  if (unit.startsWith('unit:')) return unit.slice(5);
  if (unit.startsWith('undocumented:')) return 'undocumented unit';
  return unit;
}
