import assert from 'node:assert/strict';
import test from 'node:test';
import {calculateProgram} from './compute.mjs';

test('reproduces composed methods with signed fixed-point arithmetic and bounded dependencies', () => {
  const inputs = new Map([['weather/1', {values: [-2, -1, -2], documentation: {unit: 'mm'}}],
    ['weather/2', {values: [24, 36, 48], documentation: {unit: 'mm'}}], ['temp/1', {values: [5, 10], documentation: {unit: 'Cel'}}]]);
  const methods = new Map([
    ['mean-before', {dataset: 'weather', version: 1, program: 'mean'}],
    ['difference', {dataset: 'weather', version: 2, program: 'mean,@mean-before,-'}],
    ['unsafe', {dataset: 'weather', version: 2, program: 'mean,n:0,/'}],
    ['cycle', {dataset: 'weather', version: 1, program: '@cycle'}],
    ['too-large', {dataset: 'weather', version: 2, program: 'n:1000000,n:1000000,*'}],
    ['mixed', {dataset: 'temp', version: 1, program: 'mean,@mean-before,+'}],
    ['ratio', {dataset: 'weather', version: 1, unit: '1', program: 'mean,@mean-before,/'}],
  ]);
  assert.equal(calculateProgram('mean-before', methods, inputs), -1666);
  assert.equal(calculateProgram('difference', methods, inputs), 37666);
  assert.throws(() => calculateProgram('unsafe', methods, inputs), /zero/i);
  assert.throws(() => calculateProgram('cycle', methods, inputs), /dependencies/);
  assert.throws(() => calculateProgram('too-large', methods, inputs), /bound/);
  assert.throws(() => calculateProgram('mixed', methods, inputs), /incompatible compute units/i);
  assert.equal(calculateProgram('ratio', methods, inputs), 1000);
});

test('bounded-stack/2 matches the compute realm on decimal inputs and defers realm operators to the chain', async () => {
  const {OperatorRequired, protocolOf} = await import('./compute.mjs');
  const data = new Map([['flow/1', {values: [1.5, 2.5, 4], documentation: {unit: 'm3'}}]]);
  const cases = {median: 2500, low: 1500, first: 1500, last: 4000, trend: 1250, mean: 2666, 'last,first,-': 2500, 'peak,low,/': 2666};
  for (const [program, milli] of Object.entries(cases)) {
    const definitions = new Map([['m', {id: 'm', dataset: 'flow', version: 1, program}]]);
    assert.equal(calculateProgram('m', definitions, data), milli, program);
  }
  assert.equal(protocolOf('mean,n:2,*'), 'bounded-stack/1');
  assert.equal(protocolOf('x:iqr'), 'bounded-stack/2');
  assert.throws(() => calculateProgram('r', new Map([['r', {id: 'r', dataset: 'flow', version: 1, program: 'x:iqr'}]]), data), OperatorRequired);
});
