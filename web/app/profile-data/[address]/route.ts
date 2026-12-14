import {loadProfile} from '@/lib/data/library';
import {ADDRESS} from '@/lib/adena/actions';

export const dynamic = 'force-dynamic';

/** JSON for the /me workspace: the same public profile as /u/[address]. */
export async function GET(_req: Request, {params}: {params: Promise<{address: string}>}) {
  const {address} = await params;
  if (!ADDRESS.test(address)) return Response.json({error: 'Enter a Gno address.'}, {status: 400});
  const p = await loadProfile(address);
  if (!p) return Response.json({error: 'The LivingGraph read service is unreachable.'}, {status: 503});
  return Response.json(p, {headers: {'Cache-Control': 'no-store'}});
}
