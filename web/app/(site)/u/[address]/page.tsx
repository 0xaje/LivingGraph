import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {loadProfile} from '@/lib/data/library';
import {ADDRESS} from '@/lib/adena/actions';
import {ProfileHeader} from '@/components/profile/ProfileHeader';
import {ProfileTabs} from '@/components/profile/ProfileTabs';
import {ErrorState} from '@/components/ui/States';
import {shortAddress} from '@/lib/format';

export const dynamic = 'force-dynamic';
type Props = {params: Promise<{address: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {address} = await params;
  return {title: `Contributor ${shortAddress(address)}`, description: 'Datasets, methods and runs published from one Gno address.'};
}

export default async function ProfilePage({params}: Props) {
  const {address} = await params;
  if (!ADDRESS.test(address)) notFound();
  const p = await loadProfile(address);
  return (
    <div className="container-lg pt-12 sm:pt-16 pb-24 flex flex-col gap-10">
      {p ? <><ProfileHeader p={p} eyebrow="Contributor" /><ProfileTabs p={p} /></>
        : <ErrorState title="This profile could not be read" reason="The LivingGraph read service did not answer." retryHref={`/u/${address}`} />}
      <p className="text-[12.5px] text-ink-3">Built from the objects the realms list. Addresses are public on chain; LivingGraph stores no profile of its own.</p>
    </div>
  );
}
