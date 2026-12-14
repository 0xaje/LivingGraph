import {readFile} from 'node:fs/promises';
import path from 'node:path';

// Serves the read service's published API contract (docs/openapi.json) as-is.
export async function GET() {
  try {
    const body = await readFile(path.join(process.cwd(), '..', 'docs', 'openapi.json'), 'utf8');
    return new Response(body, {headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300'}});
  } catch {
    return Response.json({error: 'The API contract is not available on this deployment.'}, {status: 404});
  }
}
