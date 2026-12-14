import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

// Stage the LivingGraph realms for one namespace, rewriting their import paths.
//
//   node scripts/stage-realms.mjs <namespace> <new output directory> [subpath]
//   node scripts/stage-realms.mjs --contrib <core namespace>[/<subpath>] <contributor namespace> <iqr|report> <new output directory>
//
// The core realms are staged at gno.land/r/<namespace>[/<subpath>]/{dataset,model,compute}. A contributor realm from
// chain/contrib is staged at gno.land/r/<contributor namespace>/<name> and imports the core realms it uses.
const NAMESPACE = /^(g1[023456789acdefghjklmnpqrstuvwxyz]{38}|[a-z][a-z0-9_]{0,39})$/;
const SUBPATH = /^[a-z][a-z0-9_]{0,39}$/;
const args = process.argv.slice(2);

async function stage(name, source, directory, rewrite) {
  await mkdir(directory);
  const files = ['gnomod.toml', name + '.gno'];
  for (const file of files) {
    const original = await readFile(new URL(file, source), 'utf8');
    await writeFile(path.join(directory, file), rewrite(original), {flag: 'wx'});
  }
}

if (args[0] === '--contrib') {
  const [, core, contributor, name, output] = args;
  const [coreNamespace, coreSubpath] = (core ?? '').split('/');
  assert(NAMESPACE.test(coreNamespace ?? '') && (coreSubpath === undefined || SUBPATH.test(coreSubpath)), 'Pass the core namespace.');
  assert(NAMESPACE.test(contributor ?? ''), 'Pass the contributor namespace.');
  assert(['iqr', 'report'].includes(name), 'Pass iqr or report.');
  assert(output, 'Pass the path of a new output directory.');
  const root = path.resolve(output);
  await mkdir(root);
  const realm = `gno.land/r/${contributor}/${name}`;
  const corePrefix = `gno.land/r/${core}/`;
  const directory = path.join(root, name);
  await stage(name, new URL(`../chain/contrib/${name}/`, import.meta.url), directory, text =>
    text.replaceAll(`gno.land/r/livinggraph/contrib/${name}`, realm).replaceAll('gno.land/r/livinggraph/', corePrefix));
  console.log(JSON.stringify([{path: realm, directory}], null, 2));
} else {
  const [namespace, output, subpath] = args;
  assert(namespace && NAMESPACE.test(namespace), 'Pass a Gno address or an owned namespace.');
  assert(subpath === undefined || SUBPATH.test(subpath), 'A subpath is one lowercase path segment.');
  assert(output, 'Pass the path of a new output directory.');
  const root = path.resolve(output);
  await mkdir(root);
  const prefix = `gno.land/r/${namespace}/` + (subpath ? subpath + '/' : '');
  const realms = [];
  for (const name of ['dataset', 'model', 'compute']) {
    const directory = path.join(root, name);
    await stage(name, new URL('../chain/' + name + '/', import.meta.url), directory, text => text.replaceAll('gno.land/r/livinggraph/', prefix));
    realms.push({path: prefix + name, directory});
  }
  console.log(JSON.stringify(realms, null, 2));
}
