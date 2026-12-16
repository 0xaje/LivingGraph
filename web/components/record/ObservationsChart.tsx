import {scaleLinear} from 'd3-scale';
import {formatInteger} from '@/lib/format';

/** Bars for the revision a run read (solid) beside another revision (dashed). Values labelled; table fallback. */
export function ObservationsChart({values, compare, label, compareLabel, unit, tone = 'page'}:
  {values: number[]; compare?: number[] | null; label: string; compareLabel?: string; unit?: string | null; tone?: 'page' | 'paper'}) {
  const all = [...values, ...(compare ?? []), 0];
  const max = Math.max(...all);
  const min = Math.min(...all);
  const height = 180;
  const y = scaleLinear().domain([min, max === min ? max + 1 : max]).range([height, 8]);
  const zero = y(0);
  const count = Math.max(values.length, compare?.length ?? 0);
  const group = 64;
  const width = Math.max(count * group, 240);
  const bar = compare ? 20 : 30;
  const ink = tone === 'paper' ? 'var(--record-ink)' : 'var(--ink)';
  return (
    <figure className="flex flex-col gap-3">
      <div tabIndex={0} role="region" aria-label={label + ' observation chart'} className="scrollbox">
        <svg width={width} height={height + 44} viewBox={`0 0 ${width} ${height + 44}`} role="img"
          aria-label={`${label}: ${values.join(', ')}${compare ? `. ${compareLabel}: ${compare.join(', ')}` : ''}`}>
          <line x1="0" x2={width} y1={zero} y2={zero} stroke="var(--line-strong)" />
          {Array.from({length: count}, (_, i) => {
            const x = i * group + group / 2;
            const a = values[i];
            const b = compare?.[i];
            return (
              <g key={i}>
                {a != null && <rect x={compare ? x - bar - 2 : x - bar / 2} width={bar} y={Math.min(y(a), zero)} height={Math.max(2, Math.abs(y(a) - zero))} rx="4" fill="var(--accent)" />}
                {b != null && <rect x={x + 2} width={bar} y={Math.min(y(b), zero)} height={Math.max(2, Math.abs(y(b) - zero))} rx="4" fill="none" stroke={ink} strokeOpacity=".55" strokeDasharray="4 3" strokeWidth="1.4" />}
                {a != null && <text x={compare ? x - bar / 2 - 2 : x} y={height + 20} textAnchor="middle" fontFamily="var(--font-plex-mono), monospace" fontSize="12" fill={ink}>{formatInteger(a)}</text>}
                {b != null && <text x={x + bar / 2 + 2} y={height + 36} textAnchor="middle" fontFamily="var(--font-plex-mono), monospace" fontSize="11" fill={ink} fillOpacity=".6">{formatInteger(b)}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="text-[12.5px] text-ink-3 flex flex-wrap gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-[3px] bg-accent" aria-hidden="true" />Solid: {label}</span>
        {compare && <span className="inline-flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-[3px] border border-dashed border-ink-2" aria-hidden="true" />Dashed: {compareLabel}</span>}
        {unit && <span>Unit: {unit}</span>}
      </figcaption>
      <div className="sr-only"><table>
        <caption>{label}{compare ? ` compared with ${compareLabel}` : ''}</caption>
        <thead><tr><th scope="col">Position</th><th scope="col">{label}</th>{compare && <th scope="col">{compareLabel}</th>}</tr></thead>
        <tbody>{Array.from({length: count}, (_, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{values[i] ?? '—'}</td>{compare && <td>{compare[i] ?? '—'}</td>}</tr>)}</tbody>
      </table></div>
    </figure>
  );
}
