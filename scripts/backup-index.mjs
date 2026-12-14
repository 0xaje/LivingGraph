import {backupIndex} from '../sdk/index-backup.mjs';

try {
  const [, , source, destination, ...extra] = process.argv;
  if (!source || !destination || extra.length) throw new Error('Usage: npm run backup:index -- <index.sqlite> <new-snapshot.sqlite>');
  console.log(JSON.stringify(await backupIndex(source, destination), null, 2));
} catch (error) {
  console.error('Index backup:', error.message);
  process.exitCode = 1;
}
