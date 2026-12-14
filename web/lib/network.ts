// Network labels are facts, never decoration. Every live number carries one.
export type NetworkKind = 'devnet' | 'testnet' | 'mainnet';

export interface NetworkInfo {
  chain: string;
  kind: NetworkKind;
  name: string;
  /** Plain-text honesty label shown beside data from this network. */
  dataLabel: string;
}

export function networkFor(chain: string): NetworkInfo {
  if (chain === 'gnoland-1') return {chain, kind: 'mainnet', name: 'gnoland-1', dataLabel: 'Mainnet'};
  if (/^(test|onyx|staging|portal|topaz)/i.test(chain)) return {chain, kind: 'testnet', name: chain === 'onyx-1' ? 'Onyx testnet' : `Testnet ${chain}`, dataLabel: 'Testnet'};
  return {chain, kind: 'devnet', name: chain === 'dev' ? 'Local devnet' : `Devnet ${chain}`, dataLabel: 'Development data'};
}

/** The chain segment in every object URL; refuse anything that is not a plausible chain ID. */
export function validChainSegment(input: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,40}$/i.test(input);
}
