import {API_BASE, upstreamPath} from '@/lib/gno/server';

// Same-origin proxy to the LivingGraph read service. GET only, allow-listed paths, bounded time.
export async function GET(request: Request, {params}: {params: Promise<{path: string[]}>}) {
  const {path} = await params;
  const url = new URL(request.url);
  let target: string;
  try {
    target = upstreamPath('/api/' + path.join('/') + url.search);
  } catch {
    return Response.json({error: 'Page unavailable.'}, {status: 404});
  }
  try {
    const upstream = await fetch(API_BASE + target, {cache: 'no-store', signal: AbortSignal.timeout(14000)});
    const headers = new Headers({'Content-Type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
    const disposition = upstream.headers.get('content-disposition');
    if (disposition) headers.set('Content-Disposition', disposition);
    const retry = upstream.headers.get('retry-after');
    if (retry) headers.set('Retry-After', retry);
    return new Response(upstream.body, {status: upstream.status, headers});
  } catch {
    return Response.json({error: 'The LivingGraph read service is unreachable.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }
}
