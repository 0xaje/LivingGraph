import {readFile} from 'node:fs/promises';
import {verifyProof} from '../sdk/evidence.mjs';

try {
  const [, , file, ...extra] = process.argv;
  if (!file || extra.length) throw new Error('Usage: node scripts/verify-run-proof.mjs <proof.json>');
  const proof = JSON.parse(await readFile(file, 'utf8'));
  console.log(JSON.stringify(verifyProof(proof), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
