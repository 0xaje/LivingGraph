'use client';
import Link from 'next/link';
import {AlertTriangle, ExternalLink, Loader2, Wallet} from 'lucide-react';
import {Dialog} from '@/components/ui/Dialog';
import {Button, buttonClass} from '@/components/ui/Button';
import {CopyButton} from '@/components/ui/CopyButton';
import {shortAddress} from '@/lib/format';
import {networkFor} from '@/lib/network';
import {useWallet} from './WalletProvider';
import {Identicon} from './Identicon';

export function ConnectButton({className}: {className?: string}) {
  const {status, account, openSheet} = useWallet();
  if (status === 'connected' && account) {
    return (
      <button type="button" onClick={openSheet} title={account.address} aria-label={`Wallet ${account.address}. Open wallet details.`}
        className={buttonClass('secondary', 'sm', `!h-11 !px-3 font-mono !text-[13px] ${className ?? ''}`)}>
        <Identicon address={account.address} /> {shortAddress(account.address)}
      </button>
    );
  }
  return (
    <button type="button" onClick={openSheet} className={buttonClass('ink', 'sm', className)} aria-haspopup="dialog">
      {status === 'connecting' ? <Loader2 size={17} className="spin" aria-hidden="true" /> :
        status === 'wrong-network' ? <AlertTriangle size={17} aria-hidden="true" /> : <Wallet size={17} strokeWidth={1.8} aria-hidden="true" />}
      {status === 'wrong-network' ? 'Wrong network' : 'Connect Adena'}
    </button>
  );
}

export function WalletSheet() {
  const {status, account, error, walletChain, chain, sheetOpen, setSheetOpen, connect, disconnect} = useWallet();
  const net = chain ? networkFor(chain) : null;
  return (
    <Dialog open={sheetOpen} onOpenChange={setSheetOpen} sheet title={status === 'connected' ? 'Your wallet' : 'Connect Adena'}
      description="Reading needs no wallet. You connect only to publish, fork or record.">
      {status === 'not-installed' && (
        <div className="flex flex-col gap-4">
          <p className="text-[15px] text-ink-2 leading-relaxed">LivingGraph couldn’t detect Adena in this tab. If it’s already installed, check that the extension can access this site, then reload the page.</p>
          <Button size="lg" onClick={() => void connect()}>Check for Adena again</Button>
          <a href="https://www.adena.app/" target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'lg')}>Get Adena <ExternalLink size={16} aria-hidden="true" /></a>
        </div>
      )}
      {(status === 'disconnected' || status === 'unknown' || status === 'error') && (
        <div className="flex flex-col gap-4">
          {error && <p role="alert" className="text-sm text-danger flex gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{error}</p>}
          <p className="text-[15px] text-ink-2">LivingGraph will ask Adena for your address on <strong className="text-ink">{net?.name ?? 'the configured network'}</strong>. Nothing is signed until you review a transaction.</p>
          <Button size="lg" onClick={() => void connect()}>Connect Adena</Button>
        </div>
      )}
      {status === 'connecting' && (
        <div role="status" className="flex items-center gap-3 text-ink-2"><Loader2 className="spin" size={20} aria-hidden="true" />Waiting for approval in Adena…</div>
      )}
      {status === 'wrong-network' && (
        <div className="flex flex-col gap-4">
          <p role="alert" className="text-[15px] leading-relaxed"><strong>Adena is on {walletChain ?? 'another network'}; this site reads {chain}.</strong></p>
          <p className="text-sm text-ink-2">Open Adena, choose Settings → Change network, select <span className="font-mono">{chain}</span>{net?.kind === 'devnet' ? ' (add a custom network pointing at your local RPC if needed)' : ''}, then connect again.</p>
          <Button size="lg" onClick={() => void connect()}>Check again</Button>
        </div>
      )}
      {status === 'connected' && account && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4">
            <Identicon address={account.address} size={32} />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[13px] break-all">{account.address}</p>
              <p className="text-[13px] text-ink-3 mt-0.5">{net?.name} · {net?.dataLabel}</p>
            </div>
            <CopyButton value={account.address} label="Copy address" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/me" onClick={() => setSheetOpen(false)} className={buttonClass('secondary', 'md')}>My workspace</Link>
            <Link href={`/u/${account.address}`} onClick={() => setSheetOpen(false)} className={buttonClass('ghost', 'md')}>Public profile</Link>
            <Button variant="ghost" onClick={disconnect} className="ml-auto">Disconnect</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
