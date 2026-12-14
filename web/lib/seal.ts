// Growth-Ring Seal geometry. Deterministic: the same observations always draw the same seal.
// Spec: flatten observations across revisions; each observation adds a ring whose radius grows
// in proportion to |value|; rings wobble with a phase taken from an FNV-1a hash of the dataset ID.

export interface SealRing {
  d: string;
  revision: number;
  /** Last ring of its revision. */
  closes: boolean;
  /** 0-based index across all rings. */
  index: number;
}

export interface SealGeometry {
  rings: SealRing[];
  revisions: number;
}

const R = 90;
const CENTER = 100;
const POINTS = 40;

export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function sealGeometry(datasetId: string, revisions: number[][]): SealGeometry {
  const flat: {value: number; revision: number; closes: boolean}[] = [];
  revisions.forEach((values, r) => values.forEach((value, i) =>
    flat.push({value, revision: r + 1, closes: i === values.length - 1})));
  const total = flat.reduce((sum, o) => sum + Math.abs(o.value), 0);
  const hash = fnv1a(datasetId);
  const phase = ((hash % 6283) / 1000);
  let radius = 0.12 * R;
  const rings: SealRing[] = [];
  flat.forEach((o, k) => {
    // Equal spacing when every value is zero, so the seal still shows its history.
    radius += 0.88 * R * (total ? Math.abs(o.value) / total : 1 / flat.length);
    const r = Math.max(radius, 2);
    const a = 0.025 * r;
    const f = 2 + ((hash >>> (k % 24)) % 3);
    const phi = phase + k * 0.7;
    let d = '';
    for (let p = 0; p <= POINTS; p++) {
      const t = (p / POINTS) * Math.PI * 2;
      const rr = r + a * Math.sin(f * t + phi) + 0.5 * a * Math.sin((f + 3) * t - phi);
      const x = CENTER + rr * Math.cos(t);
      const y = CENTER + rr * Math.sin(t);
      d += (p === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    rings.push({d: d + 'Z', revision: o.revision, closes: o.closes, index: k});
  });
  return {rings, revisions: revisions.length};
}

export type RingStyle = {width: number; opacity: number; accent: boolean; dashed: boolean};

/** Stroke rules from the spec, given the pinned revision (null = latest, no pin). */
export function ringStyle(ring: SealRing, pinned: number | null, totalRings: number): RingStyle {
  const pin = pinned ?? Number.POSITIVE_INFINITY;
  if (ring.revision > pin) {
    const inner = ring.index < totalRings - 1;
    return {width: 1.2, opacity: ring.closes ? 0.3 : 0.16, accent: false, dashed: inner};
  }
  if (ring.closes && ring.revision === pinned) return {width: 2.4, opacity: 1, accent: true, dashed: false};
  if (ring.closes) return {width: 1.6, opacity: 0.85, accent: false, dashed: false};
  return {width: 1, opacity: 0.38, accent: false, dashed: false};
}
