import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {computeRead} from './compute.mjs';

const digest = source => createHash('sha256').update(source).digest('hex');

async function inspectRealm(client, kind, height, staged) {
  const realm = client.realmFor(kind);
  const filename = kind + '.gno';
  const expected = staged ? digest(await readFile(path.join(staged, kind, filename))) : null;
  const result = await client.request('abci_query', {
    path: 'vm/qfile', data: Buffer.from(`${realm}/${filename}`).toString('base64'), height: String(height), prove: false,
  });
  const response = result.response;
  const base = response?.ResponseBase ?? response?.response_base;
  const error = base?.Error ?? base?.error;
  const source = base?.Data ?? base?.data;
  const readable = !error && typeof source === 'string';
  const sha256 = readable ? digest(Buffer.from(source, 'base64')) : null;
  const sourceMatches = expected && sha256 ? expected === sha256 : null;

  let callable = false;
  try {
    if (kind === 'compute') await computeRead(client, 'methods', 0);
    else {
      await client.readObjects(kind, kind === 'dataset' ? 'api-v1/list/0' : 'api-v1/models/0', height);
      await client.collection(kind);
      if (kind === 'model') {
        await client.readObjects('run', 'api-v1/runs/0', height);
        await client.collection('run');
      }
    }
    callable = true;
  } catch {
    // A missing or parked package, incompatible API, and failed upstream reads
    // all leave callable false. Operators must inspect Gnoweb/GPAS separately.
  }
  return {realm, filename, sourceReadable: readable, sha256, expectedSha256: expected, sourceMatches, callable,
    response: error?.['@type'] ?? (readable ? 'source returned' : 'source unavailable')};
}

export async function inspectDeployment(client, {staged} = {}) {
  const height = await client.status();
  const kinds = ['dataset', 'model'];
  if (client.computeRealm) kinds.push('compute');
  const realms = await Promise.all(kinds.map(kind => inspectRealm(client, kind, height, staged)));
  return {chain: client.chain, height, realms, verified: Boolean(staged) &&
    realms.every(realm => realm.sourceMatches === true && realm.callable)};
}
