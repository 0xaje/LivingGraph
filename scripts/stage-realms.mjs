import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const [, , namespace, output] = process.argv;
assert(namespace && /^(g1[023456789acdefghjklmnpqrstuvwxyz]{38}|[a-z][a-z0-9_]{0,39})$/.test(namespace),
  'Pass a Gno address or an owned namespace.');
assert(output, 'Pass the path of a new output directory.');
const root = path.resolve(output);
await mkdir(root);
const realms = [];
for (const name of ['dataset', 'model', 'compute']) {
  const source = new URL('../chain/' + name + '/', import.meta.url);
  const directory = path.join(root, name);
  await mkdir(directory);
  for (const file of ['gnomod.toml', name + '.gno']) {
    const original = await readFile(new URL(file, source), 'utf8');
    const namespaced = original.replaceAll('gno.land/r/livinggraph/', 'gno.land/r/' + namespace + '/');
    await writeFile(path.join(directory, file), namespaced, {flag: 'wx'});
  }
  realms.push({path: 'gno.land/r/' + namespace + '/' + name, directory});
}
console.log(JSON.stringify(realms, null, 2));
