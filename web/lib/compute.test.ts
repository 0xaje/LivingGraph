import assert from 'node:assert/strict';
import test from 'node:test';
import {OperatorRequired, calculateProgram, classicMilli, programOperators, programProtocol, programTokens} from './compute.ts';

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

test('bounded-stack/2 series instructions match the compute realm on decimals', () => {
  const data = new Map([['flow/1', {values: [1.5, 2.5, 4], unit: 'm3'}]]);
  const want: Record<string, [number, string]> = {median: [2500, 'unit:m3'], low: [1500, 'unit:m3'], first: [1500, 'unit:m3'],
    last: [4000, 'unit:m3'], trend: [1250, 'unit:m3/step'], mean: [2666, 'unit:m3'], 'last,first,-': [2500, 'unit:m3'], 'peak,low,/': [2666, '1']};
  for (const [program, [milli, unit]] of Object.entries(want)) {
    const defs = new Map([['m', {id: 'm', dataset: 'flow', version: 1, program, unit: ''}]]);
    assert.deepEqual(calculateProgram('m', defs, data), {milli, unit}, program);
  }
  assert.equal(programProtocol('mean,n:2,*'), 'bounded-stack/1');
  assert.equal(programProtocol('median'), 'bounded-stack/2');
  assert.deepEqual(programOperators('x:iqr,n:2,/'), ['iqr']);
  const defs = new Map([['r', {id: 'r', dataset: 'flow', version: 1, program: 'x:iqr', unit: ''}]]);
  assert.throws(() => calculateProgram('r', defs, data), OperatorRequired);
  assert.equal(classicMilli('mean', [24, 36, 48]), 36000);
});
