import assert from 'node:assert/strict';
import test from 'node:test';
import {validate, preview, callValues, type Ctx} from './contribute.ts';

const ctx: Ctx = {
  chain: 'dev', height: 38,
  datasets: [{id: 'rainfall', owner: 'g1owner', latest: 2, series: [[12, 18, 30], [24, 36, 48]], units: ['mm', 'mm']}],
  models: [{id: 'rainfall-mean', owner: 'g1sam', dataset: 'rainfall', algorithm: 'mean', parent: null}],
  computeMethods: [{id: 'initial-mean', owner: 'g1sam', dataset: 'rainfall', version: 1, program: 'mean', unit: 'unit:mm', parent: null}],
  runs: [{kind: 'run', id: 1, method: 'rainfall-mean', dataset: 'rainfall', version: 1, milli: 20000}],
  nextRun: 2, nextComputeRun: 1,
};

test('publish rejects a taken ID and bad observations', () => {
  const e = validate('publish', {id: 'rainfall', series: '1, x'}, ctx);
  assert.match(e.id!, /already exists/);
  assert.match(e.series!, /three decimal places/);
});

test('revise requires the expected version read from chain', () => {
  assert.match(validate('revise', {id: 'rainfall', expected: '1', series: '1'}, ctx).expected!, /must be 2/);
  assert.equal(validate('revise', {id: 'rainfall', expected: '2', series: '1,2'}, ctx).expected, undefined);
});

test('documentation must be complete when started', () => {
  const e = validate('publish', {id: 'snow', series: '1', unit: 'cm'}, ctx);
  assert.ok(e.source && e.license);
});

test('preview of a revision adds a ring and keeps old runs pinned', () => {
  const p = preview('revise', {id: 'rainfall', expected: '2', series: '1,2,3'}, ctx);
  assert.equal(p.seal?.revisions.length, 3);
  assert.equal(p.seal?.pinned, 3);
  assert.ok(p.unchanged.some(s => s.includes('Run 1 stays pinned to v1 and still replays to 20.000')));
});

test('compose preview evaluates with published dependencies and units', () => {
  const p = preview('compose', {dataset: 'rainfall', version: '2', id: 'change', program: 'mean,@initial-mean,-'}, ctx);
  assert.equal(p.value?.milli, 16000);
  const bad = preview('compose', {dataset: 'rainfall', version: '2', id: 'bad', program: 'mean,count,+'}, ctx);
  assert.match(bad.valueError!, /equal units/);
});

test('record derives the method kind for the realm call', () => {
  assert.equal(callValues('record', {id: 'initial-mean'}, ctx).methodKind, 'compute');
  assert.equal(preview('record', {id: 'rainfall-mean', version: '2'}, ctx).value?.milli, 36000);
});
