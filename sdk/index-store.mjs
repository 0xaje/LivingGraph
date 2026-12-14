import {DatabaseSync} from 'node:sqlite';
import {committedBlock, committedHeaders, indexedEvent} from './evidence.mjs';
import {integer} from './client.mjs';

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
  const searchStatements = new Map();
  let observedHead = null;
  let checkedAt = null;
  let reachable = false;
  let scanning;

  function status() {
    const latest = checkpoint.get();
    const indexedThrough = latest?.height ?? startHeight - 1;
    const lag = observedHead === null ? null : Math.max(0, observedHead - indexedThrough);
    const state = !reachable ? (checkedAt ? 'degraded' : 'starting') :
      !latest && observedHead < startHeight ? 'waiting-for-start' : lag > 0 ? 'catching-up' : 'current';
    return {chain: client.chain, startHeight, indexedThrough, indexedBlockTime: latest?.time ?? null, observedHead, lag, checkedAt,
      state};
  }

  async function scan(limit) {
    try {
      let latest = checkpoint.get();
      // Far behind a known head, the window cannot pass it: skip the status request until the head is close.
      const from = latest ? latest.height + 1 : startHeight;
      if (!reachable || observedHead === null || from + limit - 1 > observedHead) observedHead = await client.status();
      if (latest?.height > observedHead) throw new Error('RPC head is behind the stored index.');
      const next = latest ? latest.height + 1 : startHeight;
      const first = latest?.height ?? next;
      const last = Math.min(observedHead, next + limit - 1);
      const headers = first <= last ? await committedHeaders(client, first, last) : [];
      if (latest && headers.shift()?.hash !== latest.hash) throw new Error('RPC block identity changed at the stored checkpoint.');
      for (const header of headers) {
        if (latest && header.previous !== latest.hash) throw new Error('RPC returned a disconnected block.');
        const block = header.count ? await committedBlock(client, header.height) : {...header, receipts: []};
        if (block.hash !== header.hash || block.previous !== header.previous || block.count !== header.count) {
          throw new Error('RPC block disagrees with its metadata.');
        }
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

  function searchRows(sql, values) {
    let statement = searchStatements.get(sql);
    if (!statement) {
      statement = db.prepare(sql);
      searchStatements.set(sql, statement);
    }
    return statement.all(...values);
  }

  function search({kind, owner, prefix, before, limit}) {
    const filters = ['c.sequence < ?'];
    const values = [before];
    if (kind) { filters.push('c.kind=?'); values.push(kind); }
    if (owner) { filters.push('c.owner=?'); values.push(owner); }
    const contributionColumns = 'c.sequence, c.kind, c.id, c.version, c.owner, c.dataset, c.model, c.hash, c.event_index';
    const columns = `${contributionColumns} AS eventIndex, r.height`;
    const where = filters.join(' AND ');
    const size = limit + 1;
    let rows;
    if (!prefix) {
      rows = searchRows(`SELECT ${columns} FROM contributions AS c JOIN receipts AS r ON r.hash=c.hash
        WHERE ${where} ORDER BY c.sequence DESC LIMIT ?`, [...values, size]);
    } else {
      const fields = ['id', 'dataset', 'model'];
      const range = [prefix, prefix + '~'];
      const matches = fields.map(field => `(c.${field}>=? AND c.${field}<?)`).join(' OR ');
      // Common prefixes fill a page from a bounded newest-first window, without sorting all matches.
      rows = searchRows(`SELECT ${columns} FROM (SELECT ${contributionColumns} FROM contributions AS c WHERE ${where}
        ORDER BY c.sequence DESC LIMIT 256) AS c JOIN receipts AS r ON r.hash=c.hash
        WHERE ${matches} ORDER BY c.sequence DESC LIMIT ?`, [...values, ...range, ...range, ...range, size]);
      const moreOwnerRows = () => searchRows(`SELECT 1 FROM contributions AS c WHERE ${where}
        ORDER BY c.sequence DESC LIMIT 1 OFFSET 256`, values).length > 0;
      if (rows.length < size && (!owner || moreOwnerRows())) {
        // A row in the global top N must be in the top N of at least one matching branch.
        // UNION removes duplicate sequence IDs before the shared sort and cursor.
        const candidates = fields.map(field => `SELECT sequence FROM (SELECT c.sequence AS sequence
          FROM contributions AS c INDEXED BY contribution_${field} WHERE ${where} AND c.${field}>=? AND c.${field}<?
          ORDER BY c.sequence DESC LIMIT ?)`).join(' UNION ');
        rows = searchRows(`WITH matched AS (${candidates}) SELECT ${columns}
          FROM matched JOIN contributions AS c ON c.sequence=matched.sequence JOIN receipts AS r ON r.hash=c.hash
          ORDER BY c.sequence DESC LIMIT ?`, [...fields.flatMap(() => [...values, ...range, size]), size]);
      }
    }
    const items = rows.slice(0, limit);
    return {index: status(), items, nextBefore: rows.length > limit ? items.at(-1).sequence : null};
  }

  return {status, search,
    sync(limit = 12) { return scanning ??= scan(integer(limit, 1, 19)).finally(() => { scanning = undefined; }); },
    receipt(hash) { return JSON.parse(receiptQuery.get(hash)?.data ?? 'null'); },
    proof(id, kind = 'run') { return JSON.parse(proofQuery.get(kind, String(id))?.proof ?? 'null'); },
    async close() { await scanning?.catch(() => {}); db.close(); },
  };
}
