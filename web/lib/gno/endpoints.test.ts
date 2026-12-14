import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {proxiedPaths} from './endpoints.ts';

// The read service's published contract (docs/openapi.json) and the frontend's proxy allow-list must not drift.
const contract = JSON.parse(readFileSync(new URL('../../../docs/openapi.json', import.meta.url), 'utf8'));
const published = new Set(Object.keys(contract.paths));
const privatePaths = new Set(['/metrics']);

test('every proxied path is in the OpenAPI contract', () => {
  for (const target of proxiedPaths.values()) assert.ok(published.has(target), `${target} is proxied but not published`);
});

test('every public contract path is proxied, and private ones are not', () => {
  const targets = new Set(proxiedPaths.values());
  for (const path of published) {
    if (privatePaths.has(path)) assert.ok(!targets.has(path), `${path} must stay private`);
    else assert.ok(targets.has(path), `${path} is published but not proxied`);
  }
});
