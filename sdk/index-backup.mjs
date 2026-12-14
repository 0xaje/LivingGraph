import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {chmod, link, mkdtemp, rmdir, stat, unlink} from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';

export async function backupIndex(source, destination) {
  const sourceFile = path.resolve(source);
  const target = path.resolve(destination);
  if (!(await stat(sourceFile)).isFile()) throw new Error('The index source must be an existing SQLite file.');
  const temp = await mkdtemp(path.join(path.dirname(target), '.livinggraph-snapshot-'));
  const snapshot = path.join(temp, 'index.sqlite');
  try {
    const live = new DatabaseSync(sourceFile, {readOnly: true});
    try {
      live.exec('PRAGMA busy_timeout=5000');
      if (!live.prepare('SELECT value FROM identity WHERE slot=1').get()) throw new Error('Source is missing its LivingGraph identity.');
      live.prepare('VACUUM INTO ?').run(snapshot);
    } finally {
      live.close();
    }

    const copy = new DatabaseSync(snapshot, {readOnly: true});
    let report;
    try {
      const integrity = copy.prepare('PRAGMA quick_check').all();
      if (integrity.length !== 1 || integrity[0].quick_check !== 'ok') throw new Error('SQLite backup integrity check failed.');
      const identity = JSON.parse(copy.prepare('SELECT value FROM identity WHERE slot=1').get().value);
      const checkpoint = copy.prepare('SELECT height, hash FROM blocks ORDER BY height DESC LIMIT 1').get() ?? null;
      report = {chain: identity[1], checkpoint};
    } finally {
      copy.close();
    }
    const digest = createHash('sha256');
    for await (const chunk of createReadStream(snapshot)) digest.update(chunk);
    await chmod(snapshot, 0o600);
    // Publish only the complete snapshot. A pre-existing destination keeps its contents.
    await link(snapshot, target);
    return {...report, sha256: digest.digest('hex')};
  } finally {
    try { await unlink(snapshot); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    await rmdir(temp);
  }
}
