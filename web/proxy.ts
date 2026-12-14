import {NextResponse, type NextRequest} from 'next/server';

// Legacy explorer links (?kind=run&id=1) redirect to stable, chain-qualified routes.
const API = (process.env.LIVINGGRAPH_API_URL ?? 'http://127.0.0.1:4173').replace(/\/$/, '');
let chainCache: {chain: string; at: number} | null = null;

async function chain(): Promise<string | null> {
  if (chainCache && Date.now() - chainCache.at < 60000) return chainCache.chain;
  try {
    const response = await fetch(API + '/api/config', {signal: AbortSignal.timeout(3000)});
    const body = await response.json();
    if (typeof body?.chain === 'string') { chainCache = {chain: body.chain, at: Date.now()}; return body.chain; }
  } catch {}
  return null;
}

export async function proxy(request: NextRequest) {
  const {searchParams} = request.nextUrl;
  const kind = searchParams.get('kind');
  const id = searchParams.get('id');
  if (!kind || !id) return NextResponse.next();
  const c = await chain();
  if (!c) return NextResponse.next();
  const target = kind === 'run' && /^[1-9]\d*$/.test(id) ? `/r/${c}/${id}` :
    kind === 'dataset' && /^[a-z0-9-]{1,40}$/.test(id) ? `/d/${c}/${id}` :
    kind === 'model' && /^[a-z0-9-]{1,40}$/.test(id) ? `/m/${c}/${id}` :
    kind === 'tx' && /^[0-9A-Fa-f]{64}$/.test(id) ? `/tx/${c}/${id.toUpperCase()}` : null;
  return target ? NextResponse.redirect(new URL(target, request.url), 308) : NextResponse.next();
}

export const config = {matcher: '/'};
