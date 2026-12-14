import assert from 'node:assert/strict';
import test from 'node:test';
import {calculateProgram, classicMilli, programTokens} from './compute.ts';

test('classic mean truncates toward zero and peak takes the maximum', () => {
  assert.equal(classicMilli('mean', [12, 18, 30]), 20000);
  assert.equal(classicMilli('mean', [1, 1, 2]), 1333);
  assert.equal(classicMilli('mean', [-1, -1, -2]), -1333);
  assert.equal(classicMilli('peak', [24, 36, 48]), 48000);
});

test('bounded-stack programs compose and check units like the realm', () => {
  const defs = new Map([
    ['m1', {id: 'm1', dataset: 'rain', version: 1, program: 'mean', unit: ''}],
    ['m2', {id: 'm2', dataset: 'rain', version: 2, program: 'mean,@m1,-', unit: ''}],
  ]);
  const data = new Map([['rain/1', {values: [12, 18, 30], unit: 'mm'}], ['rain/2', {values: [24, 36, 48], unit: 'mm'}]]);
  assert.deepEqual(calculateProgram('m2', defs, data), {milli: 16000, unit: 'unit:mm'});
  assert.throws(() => calculateProgram('m1', new Map([['m1', {id: 'm1', dataset: 'rain', version: 1, program: 'mean,count,+', unit: ''}]]), data), /equal units/);
  assert.throws(() => programTokens('mean,drop'), /not a bounded-stack/);
});

test('infixProgram renders readable formulas', async () => {
  const {infixProgram} = await import('./compute.ts');
  assert.equal(infixProgram('mean,@initial-mean,-'), 'mean − initial-mean');
  assert.equal(infixProgram('sum,n:2,count,*,/'), 'sum ÷ (2 × count)');
  assert.equal(infixProgram('peak,mean,max'), 'max(peak, mean)');
});
