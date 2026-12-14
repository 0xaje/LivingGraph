import {DatabaseSync} from 'node:sqlite';
import {committedBlock, indexedEvent} from './evidence.mjs';

export function openIndex(file, client, startHeight) {
  const db = new DatabaseSync(file);
  try {
    db.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS identity (slot INTEGER PRIMARY KEY CHECK(slot=1), value TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS blocks (height INTEGER PRIMARY KEY, hash TEXT NOT NULL, time TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS receipts (
        hash TEXT PRIMARY KEY, height INTEGER NOT NULL REFERENCES blocks(height), data TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS contributions (
        sequence INTEGER PRIMARY KEY, hash TEXT NOT NULL REFERENCES receipts(hash), event_index INTEGER NOT NULL,
        kind TEXT NOT NULL, id TEXT NOT NULL, version INTEGER NOT NULL, owner TEXT NOT NULL, dataset TEXT NOT NULL,
        model TEXT, proof TEXT, UNIQUE(hash,event_index), UNIQUE(kind,id,version)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS contribution_owner ON contributions(owner,sequence DESC);
      CREATE INDEX IF NOT EXISTS contribution_kind ON contributions(kind,sequence DESC);
      CREATE INDEX IF NOT EXISTS contribution_id ON contributions(id);
      CREATE INDEX IF NOT EXISTS contribution_dataset ON contributions(dataset);
      CREATE INDEX IF NOT EXISTS contribution_model ON contributions(model);`);
    const identity = JSON.stringify([1, client.chain, client.datasetRealm, client.modelRealm, client.computeRealm ?? null, startHeight]);
    db.prepare('INSERT OR IGNORE INTO identity VALUES (1,?)').run(identity);
    if (db.prepare('SELECT value FROM identity WHERE slot=1').get().value !== identity) {
      throw new Error('Index database belongs to a different deployment or schema.');
    }
  } catch (error) {
    db.close();
    throw error;
  }

  const checkpoint = db.prepare('SELECT height,hash,time FROM blocks ORDER BY height DESC LIMIT 1');
  const insertBlock = db.prepare('INSERT INTO blocks VALUES (?,?,?)');
  const insertReceipt = db.prepare('INSERT INTO receipts VALUES (?,?,?)');
  const insertEvent = db.prepare(`INSERT INTO contributions(hash,event_index,kind,id,version,owner,dataset,model,proof)
    VALUES (?,?,?,?,?,?,?,?,?)`);
  const proofQuery = db.prepare('SELECT proof FROM contributions WHERE kind=? AND id=?');
  const receiptQuery = db.prepare('SELECT data FROM receipts WHERE hash=?');
  let observedHead = null;
  let checkedAt = null;
  let reachable = false;
  let scanning;

  function status() {
    const latest = checkpoint.get();
    const indexedThrough = latest?.height ?? startHeight - 1;
    const lag = observedHead === null ? null : Math.max(0, observedHead - indexedThrough);
    return {chain: client.chain, startHeight, indexedThrough, indexedBlockTime: latest?.time ?? null, observedHead, lag, checkedAt,
      state: !reachable ? (checkedAt ? 'degraded' : 'starting') : lag > 0 ? 'catching-up' : 'current'};
  }

  async function scan(limit) {
    try {
      observedHead = await client.status();
      let latest = checkpoint.get();
      if (latest) {
        if (latest.height > observedHead) throw new Error('RPC head is behind the stored index.');
        const {block_meta} = await client.request('block', {height: String(latest.height)});
        // Gno's block ID is standard base64. Preserve the durable boundary on a reset or a changed node.
        const actual = Buffer.from(block_meta?.block_id?.hash ?? '', 'base64').toString('hex').toUpperCase();
        if (actual !== latest.hash) throw new Error('RPC block identity changed at the stored checkpoint.');
      }
      for (let count = 0; count < limit; count++) {
        const next = latest ? latest.height + 1 : startHeight;
        if (next > observedHead) break;
        const block = await committedBlock(client, next);
        if (latest && block.previous !== latest.hash) throw new Error('RPC returned a disconnected block.');
        const hydrated = [];
        for (const {receipt, tx} of block.receipts) {
          const events = [];
          for (const event of receipt.events) events.push(await indexedEvent(client, block, receipt, tx, event));
          hydrated.push({receipt, events});
        }
        db.exec('BEGIN IMMEDIATE');
        try {
          const current = checkpoint.get();
          if (current?.hash !== latest?.hash || current?.height !== latest?.height) throw new Error('Another writer advanced the index.');
          insertBlock.run(block.height, block.hash, block.time);
          for (const {receipt, events} of hydrated) {
            insertReceipt.run(receipt.hash, block.height, JSON.stringify(receipt));
            events.forEach(({kind, id, version, owner, dataset, model, proof}, i) =>
              insertEvent.run(receipt.hash, receipt.events[i].index, kind, id, version, owner, dataset, model,
                proof ? JSON.stringify(proof) : null));
          }
          db.exec('COMMIT');
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
        latest = block;
      }
      reachable = true;
    } catch (error) {
      reachable = false;
      throw error;
    } finally {
      checkedAt = new Date().toISOString();
    }
    return status();
  }

  function search({kind, owner, prefix, before, limit}) {
    const filters = ['c.sequence < ?'];
    const values = [before];
    if (kind) { filters.push('c.kind=?'); values.push(kind); }
    if (owner) { filters.push('c.owner=?'); values.push(owner); }
    if (prefix) {
      filters.push('((c.id>=? AND c.id<?) OR (c.dataset>=? AND c.dataset<?) OR (c.model>=? AND c.model<?))');
      const range = [prefix, prefix + '~'];
      values.push(...range, ...range, ...range);
    }
    const rows = db.prepare(`SELECT c.sequence, c.kind, c.id, c.version, c.owner, c.dataset, c.model, c.hash,
      c.event_index AS eventIndex, r.height FROM contributions AS c JOIN receipts AS r ON r.hash=c.hash
      WHERE ${filters.join(' AND ')} ORDER BY c.sequence DESC LIMIT ?`).all(...values, limit + 1);
    const items = rows.slice(0, limit);
    return {index: status(), items, nextBefore: rows.length > limit ? items.at(-1).sequence : null};
  }

  return {status, search,
    sync(limit = 12) { return scanning ??= scan(limit).finally(() => { scanning = undefined; }); },
    receipt(hash) { return JSON.parse(receiptQuery.get(hash)?.data ?? 'null'); },
    proof(id, kind = 'run') { return JSON.parse(proofQuery.get(kind, String(id))?.proof ?? 'null'); },
    async close() { await scanning?.catch(() => {}); db.close(); },
  };
}
