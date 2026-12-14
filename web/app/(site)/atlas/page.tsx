import type {Metadata} from 'next';
import {loadAtlas} from '@/lib/data/library';
import {Atlas} from '@/components/atlas/Atlas';
import {Eyebrow} from '@/components/ui/Pill';
import {ErrorState} from '@/components/ui/States';
import {networkFor} from '@/lib/network';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Atlas',
  description: 'Every dataset, method and recorded run on the chain, joined by what each one reads.',
};

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => typeof v === 'string' ? v.slice(0, 120) : '';

export default async function AtlasPage({searchParams}: {searchParams: Search}) {
  const sp = await searchParams;
  const data = await loadAtlas();
  return (
    <div className="container-lg pt-12 sm:pt-16 pb-24">
      <div className="flex flex-col gap-4 max-w-[860px]">
        <Eyebrow rule>Atlas{data ? ` · ${networkFor(data.chain).name}` : ''}</Eyebrow>
        <h1 className="display text-[44px] sm:text-[60px] lg:text-[72px]">Follow any number <em className="font-normal text-ink-2">back to its source.</em></h1>
        <p className="text-[17px] text-ink-2 leading-relaxed max-w-[640px]">Datasets on the left, the methods that read them in the middle, the runs they recorded on the right. Select anything to light up its whole path.</p>
      </div>
      {data ? (
        <Atlas data={data} initial={{view: one(sp.view) === 'list' ? 'list' : 'graph', q: one(sp.q), focus: one(sp.focus), show: one(sp.show), author: one(sp.author)}} />
      ) : (
        <div className="mt-10"><ErrorState title="The atlas could not be read" reason="The LivingGraph read service did not answer, so nothing was loaded." next="Check the network status, then try again." retryHref="/atlas" /></div>
      )}
    </div>
  );
}
