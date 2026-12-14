import Link from 'next/link';
import {ErrorState} from '@/components/ui/States';
import {buttonClass} from '@/components/ui/Button';
import {networkFor} from '@/lib/network';

export function WrongChain({requested, configured, path}: {requested: string; configured: string; path: string}) {
  return (
    <div className="container-lg pt-16 max-w-[760px]">
      <ErrorState title={`This site reads ${networkFor(configured).name}, not ${requested}`}
        reason={<>The link names the chain <span className="font-mono">{requested}</span>, but this LivingGraph deployment reads <span className="font-mono">{configured}</span>. An object on one chain says nothing about another, so we will not show it here.</>}
        next={<>If you meant the object with the same identifier on {configured}, open it below. Otherwise use a LivingGraph deployment that reads {requested}.</>}>
        <Link href={path.replace(`/${requested}/`, `/${configured}/`)} className={buttonClass('primary', 'md', 'self-start mt-2')}>Open on {configured}</Link>
      </ErrorState>
    </div>
  );
}

export function Unavailable({what, error, retry}: {what: string; error: string; retry: string}) {
  return (
    <div className="container-lg pt-16 max-w-[760px]">
      <ErrorState title={`Couldn’t read ${what} right now`} reason={error}
        next="The node or the read service may be down. Nothing is lost: records on chain cannot change. Try again in a moment, or check network status." retryHref={retry}>
        <Link href="/status" className="link text-accent font-semibold min-h-11 inline-flex items-center">Open network status</Link>
      </ErrorState>
    </div>
  );
}
