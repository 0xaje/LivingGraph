import assert from 'node:assert/strict';
import test from 'node:test';
import {verdict, oneVariablePairs} from './verdict.ts';

const r = (id: number, method: string, version: number, milli: number) => ({kind: 'run' as const, id, dataset: 'rainfall', method, version, milli});

test('verdict names the single cause of a difference', () => {
  assert.equal(verdict(r(2, 'rainfall-mean', 2, 36000), r(3, 'rainfall-peak', 2, 48000)).line,
    'Same revision (v2), different method: +12.000 from the method alone.');
  assert.equal(verdict(r(1, 'rainfall-mean', 1, 20000), r(2, 'rainfall-mean', 2, 36000)).cause, 'revision');
  assert.equal(verdict(r(1, 'rainfall-mean', 1, 20000), r(3, 'rainfall-peak', 2, 48000)).cause, 'both');
});

test('oneVariablePairs finds the runs that isolate each variable', () => {
  const runs = [r(1, 'rainfall-mean', 1, 20000), r(2, 'rainfall-mean', 2, 36000), r(3, 'rainfall-peak', 2, 48000)];
  const pairs = oneVariablePairs(runs[0], runs[2], runs);
  assert.equal(pairs.revision?.id, 2);
  assert.equal(pairs.method, null);
});
