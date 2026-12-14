import assert from 'node:assert/strict';
import test from 'node:test';
import {GnoClient} from './client.mjs';

const config = {rpc:'http://127.0.0.1:26657', chain:'dev', datasetRealm:'gno.land/r/test/dataset', modelRealm:'gno.land/r/test/model'};

test('stops oversized RPC responses with either declared size or streaming content', async () => {
  let cancelled = 0;
  const declared = new Response(new ReadableStream({cancel() { cancelled++; }}), {headers:{'content-length':'300000'}});
  const streamed = new Response(new ReadableStream({pull(controller) { controller.enqueue(new Uint8Array(65536)); }, cancel() { cancelled++; }}));
  const replies = [declared, streamed, Response.json({id:1, result:{network:'dev'}})];
  const client = new GnoClient({...config, fetcher: async () => replies.shift()});
  await assert.rejects(client.request('status'), /byte limit/);
  await assert.rejects(client.request('status'), /byte limit/);
  assert.equal(cancelled, 2);
  assert.deepEqual(await client.request('status'), {network:'dev'});
});

test('keeps the RPC concurrency slot through body completion and restores it after failure', async () => {
  let finish;
  let calls = 0;
  const client = new GnoClient({...config, maxConcurrent:1, fetcher: async () => {
    calls++;
    if (calls === 1) return new Response(new ReadableStream({start(controller) { finish = () => controller.error(new Error('stream closed')); }}));
    if (calls === 2) return Response.json({id:2, result:{value:1}});
    return Response.json({id:'1', result:{value:2}});
  }});
  const open = client.request('status');
  const same = client.request('status');
  await assert.rejects(client.request('status', {heightGte:'11'}), /concurrency/);
  assert.equal(calls, 1);
  finish();
  await Promise.all([assert.rejects(open, /stream closed/), assert.rejects(same, /stream closed/)]);
  await assert.rejects(client.request('status'), /unexpected response envelope/);
  assert.deepEqual(await client.request('status'), {value:2});
});
