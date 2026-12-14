import Image from '@/app/(site)/cr/[chain]/[runId]/opengraph-image';

export async function GET(_: Request, ctx: {params: Promise<{chain: string; runId: string}>}) {
  return Image({params: ctx.params});
}
