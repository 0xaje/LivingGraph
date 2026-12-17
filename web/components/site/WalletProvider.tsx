'use client';
import {createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';
import {AdenaWallet, WalletError, adenaProvider, waitForAdena} from '@/lib/adena/wallet';
import type {Account} from '@/lib/adena/actions';

export type WalletStatus = 'unknown' | 'not-installed' | 'disconnected' | 'connecting' | 'connected' | 'wrong-network' | 'error';

interface WalletState {
  status: WalletStatus;
  account: Account | null;
  error: string | null;
  walletChain: string | null;
  chain: string | null;
  sheetOpen: boolean;
  openSheet: () => void;
  setSheetOpen: (open: boolean) => void;
  connect: () => Promise<Account | null>;
  disconnect: () => void;
  /** Re-read the account without prompting (used before review and sign). */
  refresh: () => Promise<Account | null>;
  wallet: () => AdenaWallet;
}

const Ctx = createContext<WalletState | null>(null);
const REMEMBER = 'livinggraph:wallet-connected';

export function WalletProvider({chain, children}: {chain: string | null; children: ReactNode}) {
  const [status, setStatus] = useState<WalletStatus>('unknown');
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [walletChain, setWalletChain] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const wallet = useCallback(() => new AdenaWallet(adenaProvider()), []);

  const apply = useCallback((result: Account | null, err?: unknown) => {
    if (result) {
      setAccount(result); setStatus('connected'); setError(null); setWalletChain(result.chainId);
      try { localStorage.setItem(REMEMBER, '1'); } catch {}
      return result;
    }
    setAccount(null);
    if (err instanceof WalletError) {
      setError(err.message);
      if (err.code === 'not-installed') setStatus('not-installed');
      else if (err.code === 'wrong-network') { setStatus('wrong-network'); setWalletChain(err.walletChain ?? null); }
      else if (err.code === 'rejected') setStatus('disconnected');
      else setStatus('error');
    } else if (err) { setError((err as Error).message); setStatus('error'); }
    return null;
  }, []);

  const refresh = useCallback(async () => {
    if (!chain) return null;
    try { return apply(await wallet().account(chain)); } catch (e) { return apply(null, e); }
  }, [chain, wallet, apply]);

  const connect = useCallback(async () => {
    if (!chain) { setError('The read service is unavailable, so the network is unknown.'); setStatus('error'); return null; }
    setStatus('connecting'); setError(null);
    try { return apply(await new AdenaWallet(await waitForAdena()).connect(chain)); } catch (e) { return apply(null, e); }
  }, [chain, apply]);

  const disconnect = useCallback(() => {
    setAccount(null); setStatus(adenaProvider() ? 'disconnected' : 'not-installed'); setError(null);
    try { localStorage.removeItem(REMEMBER); } catch {}
  }, []);

  // Never prompt on load. Re-read silently only when this browser connected before.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!adenaProvider()) {
        setStatus(current => current === 'unknown' ? 'not-installed' : current);
        return;
      }
      let remembered = false;
      try { remembered = localStorage.getItem(REMEMBER) === '1'; } catch {}
      if (remembered) void refresh(); else setStatus(current => current === 'unknown' ? 'disconnected' : current);
    }, 400);
    return () => clearTimeout(t);
  }, [refresh]);

  // Adena announces account and network changes.
  useEffect(() => {
    const provider = adenaProvider();
    if (!provider?.On || status !== 'connected') return;
    provider.On('changedAccount', () => void refresh());
    provider.On('changedNetwork', () => void refresh());
  }, [status, refresh]);

  const value = useMemo(() => ({status, account, error, walletChain, chain, sheetOpen, openSheet: () => setSheetOpen(true), setSheetOpen, connect, disconnect, refresh, wallet}),
    [status, account, error, walletChain, chain, sheetOpen, connect, disconnect, refresh, wallet]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet() {
  const value = useContext(Ctx);
  if (!value) throw new Error('useWallet outside WalletProvider');
  return value;
}
