import {transactionID} from '../../sdk/transaction-id.mjs';

const ADDRESS = /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

const name = {name: 'id', label: 'New model ID', kind: 'id'};
const method = {name: 'method', label: 'Method', choices: ['mean', 'peak']};
export const actions = new Map([
  ['publish', {label: 'Publish or revise a dataset', realm: 'dataset', func: 'Publish', fields: [
    {name: 'id', label: 'Dataset ID', kind: 'id'},
    {name: 'version', label: 'Expected current version (0 for a new dataset)', kind: 'version'},
    {name: 'series', label: 'Observations (comma-separated integers)', kind: 'series'},
  ]}],
  ['create', {label: 'Create a model', realm: 'model', func: 'Create', fields: [
    name, {name: 'dataset', label: 'Dataset ID', kind: 'id'}, method,
  ]}],
  ['fork', {label: 'Fork a model', realm: 'model', func: 'Fork', fields: [
    name, {name: 'parent', label: 'Parent model ID', kind: 'id'}, method,
  ]}],
  ['record', {label: 'Record a run', realm: 'model', func: 'Record', fields: [
    {name: 'id', label: 'Model ID', kind: 'id'},
    {name: 'version', label: 'Dataset version (0 resolves latest)', kind: 'version'},
  ]}],
]);

function validate(field, value) {
  const raw = String(value ?? '').trim();
  if (field.kind === 'id' && SLUG.test(raw)) return raw;
  if (field.kind === 'version' && /^(?:0|[1-9][0-9]{0,14})$/.test(raw)) return raw;
  if (field.kind === 'series' && raw.length <= 288) {
    const series = raw.split(',').map(item => item.trim());
    if (series.length <= 32 && series.every(item => /^-?\d{1,7}$/.test(item) && Math.abs(Number(item)) <= 1e6)) {
      return series.map(item => String(Number(item))).join(',');
    }
    throw new Error('Enter 1–32 whole numbers between −1,000,000 and 1,000,000.');
  }
  if (field.choices?.includes(raw)) return raw;
  throw new Error('Check the value for “' + field.label + '”.');
}

export function prepareAction(actionID, values, deployment, account) {
  const action = actions.get(actionID);
  const realm = deployment.realms[action?.realm];
  if (!action || !realm || account.chainId !== deployment.chain || !ADDRESS.test(account.address)) {
    throw new Error('Connect an Adena account on the configured chain before reviewing.');
  }
  const args = action.fields.map(field => validate(field, values.get(field.name)));
  return {actionID, label: action.label, chain: deployment.chain, realm, func: action.func, args, caller: account.address};
}

function walletData(reply, fallback) {
  if (reply?.code === 0 && reply?.status === 'success') return reply.data;
  if (reply?.type === 'TRANSACTION_REJECTED') throw new Error('You declined the transaction in Adena.');
  if (reply?.type === 'WALLET_LOCKED') throw new Error('Unlock Adena and try again.');
  throw new Error(fallback + (typeof reply?.message === 'string' ? ' ' + reply.message.slice(0, 160) : ''));
}

export class AdenaWallet {
  constructor(provider) {
    this.provider = provider;
  }

  async account(chain) {
    const {provider} = this;
    if (!provider?.GetAccount || !provider?.GetNetwork || !provider?.DoContract) {
      throw new Error('Install or enable the Adena extension in this browser.');
    }
    const [account, network] = await Promise.all([
      provider.GetAccount().then(reply => walletData(reply, 'Could not read your Adena account.')),
      provider.GetNetwork().then(reply => walletData(reply, 'Could not read the Adena network.')),
    ]);
    if (!ADDRESS.test(account?.address ?? '')) throw new Error('Select a Gno.land account in Adena.');
    if (account.chainId !== chain || network?.chainId !== chain) {
      throw new Error('Select ' + chain + ' in Adena, then connect again.');
    }
    let rpc;
    try { rpc = new URL(network.rpcUrl); } catch { throw new Error('Adena did not return a valid Gno RPC URL.'); }
    if (!['http:', 'https:'].includes(rpc.protocol) || rpc.username || rpc.password) {
      throw new Error('Adena did not return a usable Gno RPC URL.');
    }
    return {address: account.address, chainId: chain, rpcUrl: network.rpcUrl};
  }

  async connect(chain) {
    if (!this.provider?.AddEstablish) throw new Error('Install or enable the Adena extension in this browser.');
    const reply = await this.provider.AddEstablish('LivingGraph', chain);
    if (reply?.type !== 'ALREADY_CONNECTED') walletData(reply, 'Adena connection failed.');
    return this.account(chain);
  }

  async sign(preview, deployment) {
    const action = actions.get(preview.actionID);
    if (!action || preview.chain !== deployment.chain || preview.realm !== deployment.realms[action.realm] ||
        preview.func !== action.func) throw new Error('The deployment changed. Review the transaction again.');
    const account = await this.account(preview.chain);
    if (account.address !== preview.caller) throw new Error('The Adena account changed. Reconnect and review again.');
    // Adena's approval window pins this network. Fees are estimated and shown by Adena.
    const response = await this.provider.DoContract({
      networkInfo: {chainId: account.chainId, rpcUrl: account.rpcUrl},
      messages: [{type: '/vm.m_call', value: {
        caller: preview.caller, pkg_path: preview.realm, func: preview.func, args: preview.args, send: '',
      }}],
    });
    const result = walletData(response, 'Adena did not report a successful submission.');
    if (result?.document?.chain_id && result.document.chain_id !== preview.chain) {
      throw new Error('Adena reported a different signing chain. Check wallet history before retrying.');
    }
    try {
      return transactionID(result?.hash).hex;
    } catch {
      throw new Error('Adena returned no usable hash. Check wallet history before retrying.');
    }
  }
}
