import 'server-only';
import {loadLibrary, libraryRevisions, recordRows, type RecordRow} from './library';

export function parseRef(v: string | undefined): {kind: 'run' | 'compute-run'; id: number} | null {
  const m = /^(c?)([1-9]\d{0,15})$/.exec(v ?? '');
  return m ? {kind: m[1] ? 'compute-run' : 'run', id: Number(m[2])} : null;
}
export const refOf = (r: Pick<RecordRow, 'kind' | 'id'>) => `${r.kind === 'compute-run' ? 'c' : ''}${r.id}`;

/** Two records from the library, with every run for the picker and seals. */
export async function loadCompare(a: string | undefined, b: string | undefined) {
  const lib = await loadLibrary();
  if (!lib) return null;
  const rows = recordRows(lib);
  const revisions = await libraryRevisions(lib);
  const find = (ref: ReturnType<typeof parseRef>) => ref ? rows.find(r => r.kind === ref.kind && r.id === ref.id) ?? null : null;
  return {chain: lib.chain, height: lib.height, rows, revisions, a: find(parseRef(a)), b: find(parseRef(b)), aRef: a ?? '', bRef: b ?? ''};
}
