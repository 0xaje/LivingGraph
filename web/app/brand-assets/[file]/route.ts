import {brandAssets} from '@/lib/brand';

export function generateStaticParams() { return Object.keys(brandAssets).map(file => ({file})); }

export async function GET(_req: Request, {params}: {params: Promise<{file: string}>}) {
  const asset = brandAssets[(await params).file];
  if (!asset) return new Response('Not found', {status: 404});
  return new Response(asset.svg, {headers: {'Content-Type': 'image/svg+xml; charset=utf-8', 'Content-Disposition': `attachment; filename="${(await params).file}"`, 'Cache-Control': 'public, max-age=86400'}});
}
