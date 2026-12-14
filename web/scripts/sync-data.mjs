// Copy the repository files the site serves into web/data/ so the build bundles them.
// Hosts that deploy only web/ (such as Vercel) cannot read ../ at runtime.
import {copyFile, mkdir} from 'node:fs/promises';

const files = [['../evidence/deployment.json', 'deployment.json'], ['../docs/openapi.json', 'openapi.json']];
await mkdir(new URL('../data/', import.meta.url), {recursive: true});
for (const [from, to] of files) await copyFile(new URL(`../${from}`, import.meta.url), new URL(`../data/${to}`, import.meta.url));
console.log('Synced %d data files into web/data.', files.length);
