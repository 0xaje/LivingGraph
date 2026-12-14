import assert from 'node:assert/strict';
import test from 'node:test';
import {assertSignable, parseSeries, prepareCall} from './actions.ts';

const deployment = {chain: 'dev', realms: {dataset: 'gno.land/r/livinggraph/dataset', model: 'gno.land/r/livinggraph/model', compute: 'gno.land/r/livinggraph/compute'}};
const account = {address: 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5', chainId: 'dev'};

test('documented publish uses PublishDocumented with canonical values', () => {
  const call = prepareCall('publish', {id: 'rainfall', series: '12, 18 30', unit: 'mm', source: 'https://example.org/r', license: 'CC-BY-4.0'}, deployment, account);
  assert.equal(call.func, 'PublishDocumented');
  assert.deepEqual(call.args, ['rainfall', '0', '12,18,30', 'mm', 'https://example.org/r', 'CC-BY-4.0']);
});

test('series validation mirrors the realm bounds', () => {
  assert.throws(() => parseSeries(Array(121).fill(1).join(',')), /at most 120/);
  assert.equal(parseSeries(Array(120).fill(1).join(',')).length, 120);
  assert.throws(() => parseSeries('1000001'), /outside/);
  assert.throws(() => parseSeries('1.5001'), /three decimal places/);
  assert.deepEqual(parseSeries('24.50 −0.125, 36 -0'), [24.5, -0.125, 36, 0]);
});

test('compute record and fork route to the compute realm and refuse a changed deployment', () => {
  const call = prepareCall('record', {id: 'change-in-mean', methodKind: 'compute'}, deployment, account);
  assert.equal(call.realm, deployment.realms.compute);
  assert.deepEqual(call.args, ['change-in-mean']);
  assert.throws(() => assertSignable(call, {...deployment, realms: {...deployment.realms, compute: 'gno.land/r/other/compute'}}), /deployment changed/);
  assert.throws(() => prepareCall('fork', {id: 'x', parent: 'y', parentKind: 'compute', program: 'mean,drop'}, deployment, account), /bounded-stack/);
});

test('a wallet on another chain cannot prepare a call', () => {
  assert.throws(() => prepareCall('create', {id: 'a', dataset: 'b', algorithm: 'mean'}, deployment, {...account, chainId: 'gnoland-1'}), /configured chain/);
});
