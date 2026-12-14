import spec from '@/data/openapi.json';

// Serves the read service's published API contract (docs/openapi.json, copied into web/data at build time).
export function GET() {
  return new Response(JSON.stringify(spec), {headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300'}});
}
