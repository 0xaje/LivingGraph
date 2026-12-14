import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {verifyProof} from './proof.ts';

const load = (f: string) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));

test('verifies a classic and a composed proof in the browser port', async () => {
  assert.equal((await verifyProof(load('run-proof.json'))).milli, 20000);
  assert.equal((await verifyProof(load('compute-proof.json'))).milli, 16000);
});

test('rejects a changed observation', async () => {
  const p = load('run-proof.json');
  p.input.values[0] += 1;
  await assert.rejects(verifyProof(p), /digest/);
});
