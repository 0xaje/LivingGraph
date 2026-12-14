'use client';
import {createContext, useCallback, useContext, useEffect, useState, type ReactNode} from 'react';
import {networkFor, type NetworkInfo} from '@/lib/network';

interface NetworkState {
  chain: string | null;
  info: NetworkInfo | null;
  height: number | null;
  lastReadAt: number | null;
  reachable: boolean | null;
  /** Report a successful read (from any page) so the pill can show the live dot. */
  report: (height: number | null | undefined) => void;
}

const Ctx = createContext<NetworkState | null>(null);

export function NetworkProvider({chain, children}: {chain: string | null; children: ReactNode}) {
  const [height, setHeight] = useState<number | null>(null);
  const [lastReadAt, setLastReadAt] = useState<number | null>(null);
  const [reachable, setReachable] = useState<boolean | null>(null);
  const report = useCallback((h: number | null | undefined) => {
    if (typeof h === 'number' && h > 0) setHeight(prev => Math.max(prev ?? 0, h));
    setLastReadAt(Date.now());
    setReachable(true);
  }, []);
  useEffect(() => {
    let stop = false;
    async function poll() {
      try {
        const response = await fetch('/api/readyz', {cache: 'no-store', signal: AbortSignal.timeout(10000)});
        const body = await response.json().catch(() => null);
        if (stop) return;
        if (typeof body?.height === 'number') report(body.height);
        else setReachable(false);
      } catch {
        if (!stop) setReachable(false);
      }
    }
    poll();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') poll(); }, 30000);
    return () => { stop = true; clearInterval(timer); };
  }, [report]);
  return <Ctx.Provider value={{chain, info: chain ? networkFor(chain) : null, height, lastReadAt, reachable, report}}>{children}</Ctx.Provider>;
}

export function useNetwork() {
  const value = useContext(Ctx);
  if (!value) throw new Error('useNetwork outside NetworkProvider');
  return value;
}
