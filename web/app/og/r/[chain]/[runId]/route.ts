import Image from '@/app/(site)/r/[chain]/[runId]/opengraph-image';

// Stable share-image URL for the Share dialog and downloads.
export async function GET(_: Request, ctx: {params: Promise<{chain: string; runId: string}>}) {
  return Image({params: ctx.params});
}
