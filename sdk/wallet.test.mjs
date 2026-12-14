import assert from 'node:assert/strict';
import test from 'node:test';
import {AdenaWallet, prepareAction} from '../app/public/wallet.mjs';

const address = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const other = 'g1manfred47kzduec920z88wfr64ylksmdcedlf5';
const deployment = {chain: 'gnoland-1', realms: {dataset: 'gno.land/r/livinggraph/dataset',
  model: 'gno.land/r/livinggraph/model'}};
const valid = {address, chainId: deployment.chain};
const values = input => new Map(Object.entries(input));
const response = data => ({code: 0, status: 'success', data});

test('prepares fixed realm operations and canonicalizes an observation series', () => {
  const draft = prepareAction('publish', values({id: 'readings', version: '1', series: '-2, 004,0'}), deployment, valid);
  assert.deepEqual(draft.args, ['readings', '1', '-2,4,0']);
  assert.equal(draft.realm, deployment.realms.dataset);
  assert.equal(draft.func, 'Publish');
  assert.throws(() => prepareAction('transfer', values({}), deployment, valid), /connect/i);
  assert.throws(() => prepareAction('publish', values({id: 'readings', version: '1', series: '1000001'}),
    deployment, valid), /whole numbers/);
});

test('pins the account and network and asks the provider for one zero-send MsgCall', async () => {
  let account = valid;
  let request;
  const wallet = new AdenaWallet({
    AddEstablish: async () => ({type: 'ALREADY_CONNECTED'}),
    GetAccount: async () => response(account),
    GetNetwork: async () => response({chainId: deployment.chain, rpcUrl: 'https://rpc.gno.land'}),
    DoContract: async params => {
      request = params;
      return response({hash: 'a3'.repeat(32), document: {chain_id: deployment.chain}});
    },
  });
  const signedAccount = await wallet.connect(deployment.chain);
  const draft = prepareAction('fork', values({id: 'variant', parent: 'baseline', method: 'peak'}), deployment, signedAccount);
  assert.equal(await wallet.sign(draft, deployment), 'A3'.repeat(32));
  assert.deepEqual(request, {
    networkInfo: {chainId: deployment.chain, rpcUrl: 'https://rpc.gno.land'},
    messages: [{type: '/vm.m_call', value: {caller: address, pkg_path: deployment.realms.model,
      func: 'Fork', args: ['variant', 'baseline', 'peak'], send: ''}}],
  });
  request = undefined;
  account = {...valid, address: other};
  await assert.rejects(wallet.sign(draft, deployment), /account changed/);
  assert.equal(request, undefined);
  account = {...valid, chainId: 'onyx-1'};
  await assert.rejects(wallet.sign(draft, deployment), /Select gnoland-1/);
  assert.equal(request, undefined);
});
