import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {hostedConfig, metricsAuthorized} from '../sdk/hosting.mjs';

test('hosted startup requires the complete realm set and an absolute index path', async () => {
  const env = {LIVINGGRAPH_RPC_URL:'http://127.0.0.1:26657', LIVINGGRAPH_CHAIN_ID:'dev',
    LIVINGGRAPH_DATASET_REALM:'gno.land/r/test/dataset', LIVINGGRAPH_MODEL_REALM:'gno.land/r/test/model',
    LIVINGGRAPH_COMPUTE_REALM:'gno.land/r/test/compute', LIVINGGRAPH_GNOWEB_URL:'http://127.0.0.1:8888',
    LIVINGGRAPH_INDEX_DB:path.join(tmpdir(),'fixture.sqlite'), LIVINGGRAPH_INDEX_START_HEIGHT:'3'};
  await assert.rejects(hostedConfig({...env,LIVINGGRAPH_COMPUTE_REALM:''}), /LIVINGGRAPH_COMPUTE_REALM/);
  await assert.rejects(hostedConfig({...env,LIVINGGRAPH_INDEX_DB:':memory:'}), /absolute path/);
  await assert.rejects(hostedConfig({...env,LIVINGGRAPH_INDEX_START_HEIGHT:'0'}), /range/);
  const result = await hostedConfig(env);
  assert.equal(result.client.realmFor('compute'), env.LIVINGGRAPH_COMPUTE_REALM);
  assert.equal(result.startHeight, 3);
});

test('metrics require the exact bearer token when one is configured', () => {
  assert.equal(metricsAuthorized(undefined, ''), true);
  assert.equal(metricsAuthorized('Bearer s3cret-value', 's3cret-value'), true);
  for (const header of [undefined, '', 'Bearer s3cret-valu', 'Bearer s3cret-value ', 'bearer s3cret-value', 's3cret-value'])
    assert.equal(metricsAuthorized(header, 's3cret-value'), false, String(header));
});

test('the read API contract covers the registered backend paths and resolves its schema references', async () => {
  const [source, raw] = await Promise.all([readFile(new URL('server.mjs', import.meta.url), 'utf8'),
    readFile(new URL('../docs/openapi.json', import.meta.url), 'utf8')]);
  const spec = JSON.parse(raw);
  const paths = [...source.matchAll(/url\.pathname === '(\/(?:api\/[a-z-]+(?:\/[a-z-]+)*|healthz|readyz|metrics))'/g)].map(match => match[1]);
  assert.deepEqual(Object.keys(spec.paths).sort(), [...new Set(paths)].sort());
  const operationIDs = Object.values(spec.paths).map(item => item.get.operationId);
  assert.equal(new Set(operationIDs).size, operationIDs.length);
  for (const [, reference] of raw.matchAll(/"\$ref"\s*:\s*"(#\/[^" ]+)"/g)) {
    assert(reference.slice(2).split('/').reduce((item, key) => item?.[key], spec), reference);
  }
});
