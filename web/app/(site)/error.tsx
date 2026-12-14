'use client';
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {RotateCcw, WifiOff} from 'lucide-react';
import {Button, buttonClass} from '@/components/ui/Button';
import {Eyebrow} from '@/components/ui/Pill';

/** Error boundary with an offline variant. Never shows a stack trace or internal message. */
export default function SiteError({reset}: {error: Error & {digest?: string}; reset: () => void}) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    addEventListener('online', update); addEventListener('offline', update);
    return () => { removeEventListener('online', update); removeEventListener('offline', update); };
  }, []);
  return (
    <div className="container-lg pt-20 pb-28 flex flex-col gap-5 max-w-[720px]" role="alert">
      <Eyebrow rule>{offline ? 'Offline' : 'Something went wrong'}</Eyebrow>
      <h1 className="display text-[44px] sm:text-[56px]">{offline ? <>You’re offline. <em className="font-normal text-ink-2">The record isn’t.</em></> : <>This page didn’t load. <em className="font-normal text-ink-2">The chain is unchanged.</em></>}</h1>
      <p className="text-[17px] text-ink-2 leading-relaxed">
        {offline ? 'Reconnect to read the chain. Drafts and tracked receipts are kept in this browser.' : 'A read failed while building this page. Nothing was written and no wallet was asked to sign. Try again, or check whether the network is answering.'}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reset} icon={offline ? <WifiOff size={16} aria-hidden="true" /> : <RotateCcw size={16} aria-hidden="true" />}>Try again</Button>
        <Link href="/status" className={buttonClass('secondary')}>Network status</Link>
      </div>
    </div>
  );
}
