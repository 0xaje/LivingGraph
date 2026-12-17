// Adena adapter, ported from app/public/wallet.mjs with the same guarantees:
// account and network checks before signing, signer re-check at sign time, chain check on the result,
// and no retry that could sign twice.
import {transactionID} from '../tx-id.js';
import {ADDRESS, assertSignable, type Account, type Deployment, type PreparedCall} from './actions.ts';

export interface AdenaReply { code?: number; status?: string; type?: string; message?: string; data?: any }
export interface AdenaProvider {
  AddEstablish(name: string, chain?: string): Promise<AdenaReply>;
  GetAccount(): Promise<AdenaReply>;
  GetNetwork(): Promise<AdenaReply>;
  DoContract(request: unknown): Promise<AdenaReply>;
  On?(event: string, callback: (value: unknown) => void): void;
}

export class WalletError extends Error {
  constructor(message: string, readonly code: 'not-installed' | 'rejected' | 'locked' | 'wrong-network' | 'account-changed' | 'deployment-changed' | 'failed', readonly walletChain?: string) {
    super(message);
  }
}

function walletData(reply: AdenaReply | undefined, fallback: string) {
  if (reply?.code === 0 && reply?.status === 'success') return reply.data;
  if (reply?.type === 'TRANSACTION_REJECTED') throw new WalletError('You declined in Adena. Nothing was sent; your draft is still here.', 'rejected');
  if (reply?.type === 'WALLET_LOCKED') throw new WalletError('Unlock Adena and try again.', 'locked');
  throw new WalletError(fallback + (typeof reply?.message === 'string' ? ' ' + reply.message.slice(0, 160) : ''), 'failed');
}

export function adenaProvider(): AdenaProvider | null {
  if (typeof window === 'undefined') return null;
  const provider = (window as any).adena;
  return provider && ['AddEstablish', 'GetAccount', 'GetNetwork', 'DoContract'].every(name => typeof provider[name] === 'function') ? provider : null;
}

/** The extension can finish installing its page bridge after the first render. */
export async function waitForAdena(): Promise<AdenaProvider | null> {
  const deadline = Date.now() + 1200;
  let provider = adenaProvider();
  while (!provider && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 100));
    provider = adenaProvider();
  }
  return provider;
}

export class AdenaWallet {
  constructor(readonly provider: AdenaProvider | null) {}

  async account(chain: string): Promise<Account> {
    const {provider} = this;
    if (!provider) throw new WalletError('LivingGraph could not detect Adena in this tab.', 'not-installed');
    const [account, network] = await Promise.all([
      provider.GetAccount().then(r => walletData(r, 'Could not read your Adena account.')),
      provider.GetNetwork().then(r => walletData(r, 'Could not read the Adena network.')),
    ]);
    if (!ADDRESS.test(account?.address ?? '')) throw new WalletError('Select a Gno.land account in Adena.', 'failed');
    if (account.chainId !== chain || network?.chainId !== chain) {
      throw new WalletError(`Adena is on ${network?.chainId ?? account.chainId ?? 'another network'}; this site reads ${chain}.`, 'wrong-network', network?.chainId ?? account.chainId);
    }
    let rpc: URL;
    try { rpc = new URL(network.rpcUrl); } catch { throw new WalletError('Adena did not return a valid Gno RPC URL.', 'failed'); }
    if (!['http:', 'https:'].includes(rpc.protocol) || rpc.username || rpc.password) throw new WalletError('Adena did not return a usable Gno RPC URL.', 'failed');
    return {address: account.address, chainId: chain, rpcUrl: network.rpcUrl};
  }

  async connect(chain: string): Promise<Account> {
    if (!this.provider?.AddEstablish) throw new WalletError('LivingGraph could not detect Adena in this tab.', 'not-installed');
    const reply = await this.provider.AddEstablish('LivingGraph', chain);
    if (reply?.type !== 'ALREADY_CONNECTED') walletData(reply, 'Adena connection failed.');
    return this.account(chain);
  }

  async sign(call: PreparedCall, deployment: Deployment): Promise<string> {
    try {
      assertSignable(call, deployment);
    } catch (error) {
      throw new WalletError((error as Error).message, 'deployment-changed');
    }
    const account = await this.account(call.chain);
    if (account.address !== call.caller) throw new WalletError('The Adena account changed. Review again with the new account.', 'account-changed');
    // Adena's approval window pins this network. Fees are estimated and shown by Adena.
    const response = await this.provider!.DoContract({
      networkInfo: {chainId: account.chainId, rpcUrl: account.rpcUrl},
      messages: [{type: '/vm.m_call', value: {caller: call.caller, pkg_path: call.realm, func: call.func, args: call.args, send: ''}}],
    });
    const result = walletData(response, 'Adena did not report a successful submission.');
    if (result?.document?.chain_id && result.document.chain_id !== call.chain) {
      throw new WalletError('Adena reported a different signing chain. Check wallet history before retrying.', 'wrong-network');
    }
    try {
      return transactionID(result?.hash).hex;
    } catch {
      throw new WalletError('Adena returned no usable hash. Check wallet history before retrying.', 'failed');
    }
  }
}
