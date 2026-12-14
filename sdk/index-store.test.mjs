import assert from 'node:assert/strict';
import {mkdtemp, readdir, rmdir, unlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {openIndex} from './index-store.mjs';

test('resumes a durable checkpoint and holds it across RPC outage or reset', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'livinggraph-index-test-'));
  const file = path.join(directory, 'index.sqlite');
  const hash = height => Buffer.alloc(32, height).toString('base64');
  let head = 2;
  let offline = false;
  let reset = false;
  const client = {chain: 'dev', datasetRealm: 'gno.land/r/test/dataset', modelRealm: 'gno.land/r/test/model',
    async status() {
      if (offline) throw new Error('RPC offline');
      return head;
    },
    async request(method, params) {
      assert.equal(method, 'blockchain', 'empty blocks only need committed metadata');
      const min = Number(params.minHeight);
      const max = Number(params.maxHeight);
      return {block_metas: Array.from({length:max - min + 1}, (_, i) => {
        const height = max - i;
        return {header: {chain_id:'dev', height, time:'2026-12-14T00:00:00Z', num_txs:0,
          last_block_id: {hash:height === 1 ? null : hash(height - 1)}}, block_id:{hash:hash(height + (reset ? 10 : 0))}};
      })};
    }};
  let store;
  try {
    store = openIndex(file, client, 1);
    const first = store.sync(1);
    assert.equal(store.sync(), first);
    assert.equal((await first).indexedThrough, 1);
    await store.close();
    store = null;
    assert.throws(() => openIndex(file, {...client, chain: 'other'}, 1), /different deployment/);
    store = openIndex(file, client, 1);
    assert.equal((await store.sync()).indexedThrough, 2);
    offline = true;
    await assert.rejects(store.sync(), /offline/);
    assert.equal(store.status().state, 'degraded');
    assert.equal(store.status().indexedThrough, 2);
    offline = false;
    reset = true;
    head = 3;
    await assert.rejects(store.sync(), /identity changed/);
    assert.equal(store.status().indexedThrough, 2);
    reset = false;
    assert.equal((await store.sync()).indexedThrough, 3);
    assert.equal(store.status().state, 'current');
  } finally {
    await store?.close();
    for (const name of await readdir(directory)) await unlink(path.join(directory, name));
    await rmdir(directory);
  }
});

test('reports waiting when the deployment start is above the RPC head', async () => {
  const store = openIndex(':memory:', {chain:'dev', datasetRealm:'gno.land/r/test/dataset', modelRealm:'gno.land/r/test/model',
    status: async () => 9}, 10);
  try {
    const state = await store.sync();
    assert.equal(state.state, 'waiting-for-start');
    assert.equal(state.indexedBlockTime, null);
  } finally {
    await store.close();
  }
});
