import type {Metadata} from 'next';
import {loadContributeContext} from '@/lib/data/library';
import {Contribute} from '@/components/contribute/Contribute';
import {Eyebrow} from '@/components/ui/Pill';
import {ErrorState} from '@/components/ui/States';
import {networkFor} from '@/lib/network';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {title: 'Contribute', description: 'Publish a dataset, revise it, create, compose or fork a method, or record a run. Reviewed line by line before Adena signs.'};

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => typeof v === 'string' ? v.slice(0, 200) : '';

export default async function ContributePage({searchParams}: {searchParams: Search}) {
  const sp = await searchParams;
  const ctx = await loadContributeContext();
  const prefill: Record<string, string> = {};
  for (const k of ['dataset', 'method', 'parent', 'version', 'kind']) if (one(sp[k])) prefill[k] = one(sp[k]);
  return (
    <div className="container-lg pt-12 sm:pt-16 pb-24">
      <div className="flex flex-col gap-4 max-w-[860px] mb-10">
        <Eyebrow rule>Contribute{ctx ? ` · ${networkFor(ctx.chain).name}` : ''}</Eyebrow>
        <h1 className="display text-[44px] sm:text-[60px] lg:text-[68px]">Add to the record. <em className="font-normal text-ink-2">Never over it.</em></h1>
      </div>
      {ctx ? <Contribute ctx={ctx} initial={{action: one(sp.action), step: one(sp.step), hash: one(sp.hash), prefill}} />
        : <ErrorState title="Contributing is paused" reason="The read service could not be reached, so the current chain state cannot be checked." next="Nothing can be validated without it, so nothing will be signed. Try again shortly." retryHref="/contribute" />}
    </div>
  );
}
