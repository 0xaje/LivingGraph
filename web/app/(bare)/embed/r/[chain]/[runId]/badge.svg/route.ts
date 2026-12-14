import {loadBadge} from '@/lib/data/badge';
import {formatMilli} from '@/lib/format';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]!));

/** Static SVG badge for Markdown READMEs and papers. Reads a live realm replay on each request. */
export async function GET(_: Request, {params}: {params: Promise<{chain: string; runId: string}>}) {
  const {chain, runId} = await params;
  if (!/^[1-9]\d{0,15}$/.test(runId)) return new Response('Not found', {status: 404});
  const d = await loadBadge('run', chain, Number(runId));
  const left = d.verified ? 'Reproducible' : 'Not verified';
  const right = `${d.method}${d.version != null ? ` v${d.version}` : ''} · ${d.milli != null ? formatMilli(d.milli) : '—'}${d.verified ? ' ✓' : ''}`;
  const lw = left.length * 7.4 + 22;
  const rw = right.length * 7.2 + 20;
  const color = d.verified ? '#0E7A55' : '#8A5A00';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + rw}" height="24" role="img" aria-label="${esc(left)}: ${esc(right)}">
<title>${esc(left)}: ${esc(right)}</title><rect rx="12" width="${lw + rw}" height="24" fill="#14151A"/><rect rx="12" width="${lw}" height="24" fill="${color}"/>
<g fill="#fff" font-family="IBM Plex Mono,ui-monospace,monospace" font-size="12"><text x="11" y="16">${esc(left)}</text><text x="${lw + 10}" y="16" fill="#F2EFE8">${esc(right)}</text></g></svg>`;
  return new Response(svg, {headers: {'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=60'}});
}
