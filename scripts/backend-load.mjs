import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {performance} from 'node:perf_hooks';
import {openIndex} from '../sdk/index-store.mjs';

function summary(samples, started) {
  const sorted = [...samples].sort((a, b) => a - b);
  const percentile = fraction => Number(sorted[Math.ceil(sorted.length * fraction) - 1].toFixed(2));
  const seconds = (performance.now() - started) / 1000;
  return {samples: samples.length, requestsPerSecond: Number((samples.length / seconds).toFixed(1)),
    p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99), maxMs: percentile(1)};
}

export async function loadBackend(origin, receiptHash) {
  const url = new URL(origin);
  assert.equal(url.hostname, '127.0.0.1', 'Backend load checks use the disposable loopback service only.');
  async function request(route) {
    try {
      const result = await fetch(new URL(route, url), {signal: AbortSignal.timeout(10000)});
      const payload = await result.json();
      assert.equal(result.status, 200, JSON.stringify(payload));
      assert.equal(typeof payload, 'object');
    } catch (cause) {
      throw new Error(`Backend load request failed at ${route.split('?')[0]}.`, {cause});
    }
  }
  async function batch(routes, count, concurrency) {
    for (const route of routes) await request(route);
    const started = performance.now();
    const samples = [];
    await Promise.all(Array.from({length: concurrency}, async (_, worker) => {
      for (let i = worker; i < count; i += concurrency) {
        const time = performance.now();
        await request(routes[i % routes.length]);
        samples.push(performance.now() - time);
      }
    }));
    return {concurrency, ...summary(samples, started)};
  }
  async function sustained(routes, durationMs, concurrency) {
    const samples = [];
    const started = performance.now();
    const end = started + durationMs;
    await Promise.all(Array.from({length:concurrency}, async (_, worker) => {
      for (let i = worker; performance.now() < end; i++) {
        const time = performance.now();
        await request(routes[i % routes.length]);
        samples.push(performance.now() - time);
      }
    }));
    return {concurrency, durationMs, ...summary(samples, started)};
  }
  const indexed = ['/api/discovery?kind=run&q=rainfall&limit=20', '/api/run-proof?id=1', '/api/run-proof?kind=compute-run&id=1'];
  const live = ['/api/graph', '/api/replay?id=1', '/api/compute?kind=replay&id=1', `/api/transaction?hash=${receiptHash}`];
  return {
    indexed: await batch(indexed, 600, 16),
    live: await batch(live, 160, 8),
    mixed: await batch([...indexed, ...live], 280, 12),
    sustainedMixed: await sustained([...indexed, ...live], 15000, 12),
  };
}

export async function loadIndexCorpus(file) {
  const identity = {chain: 'synthetic-load', datasetRealm: 'gno.land/r/load/dataset', modelRealm: 'gno.land/r/load/model'};
  let store = openIndex(file, identity, 1);
  await store.close();
  const db = new DatabaseSync(file);
  try {
    db.exec(`BEGIN;
      INSERT INTO blocks VALUES (1,'synthetic','2026-12-14T00:00:00Z');
      INSERT INTO receipts VALUES ('synthetic',1,'{}');
      WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n < 100000)
      INSERT INTO contributions(hash,event_index,kind,id,version,owner,dataset,model)
      SELECT 'synthetic',n,CASE WHEN n%5=0 THEN 'dataset' ELSE 'run' END,
        CASE WHEN n%5=0 THEN printf('series-%06d',n) ELSE CAST(n AS TEXT) END,
        1,printf('owner-%04d',n%997),printf('series-%06d',n),printf('method-%06d',n) FROM seq;
      COMMIT; ANALYZE;`);
  } finally {
    db.close();
  }
  store = openIndex(file, identity, 1);
  try {
    const queries = [
      {label:'recent runs', kind:'run', count:20},
      {label:'broad prefix', prefix:'series-', count:20},
      {label:'sparse prefix', prefix:'series-00004', count:10},
      {label:'absent prefix', prefix:'series-999999', count:0},
      {label:'contributor', owner:'owner-0001', count:20},
      {label:'combined filters', kind:'run', owner:'owner-0001', prefix:'series-000001', count:1},
    ];
    const results = store.search({prefix:'series-0000', before:Number.MAX_SAFE_INTEGER, limit:20});
    const next = store.search({prefix:'series-0000', before:results.nextBefore, limit:20});
    assert.equal(results.items.length, 20);
    assert.equal(next.items.length, 20);
    assert.equal(new Set([...results.items, ...next.items].map(item => item.sequence)).size, 40);
    assert.equal(next.items[0].sequence, results.items.at(-1).sequence - 1);
    return {indexedEvents:100000, queries: queries.map(({label, count, ...filters}) => {
      const options = {before:Number.MAX_SAFE_INTEGER, limit:20, ...filters};
      assert.equal(store.search(options).items.length, count, label);
      const started = performance.now();
      const samples = Array.from({length:60}, () => {
        const time = performance.now();
        store.search(options);
        return performance.now() - time;
      });
      return {label, ...summary(samples, started)};
    })};
  } finally {
    await store.close();
  }
}
