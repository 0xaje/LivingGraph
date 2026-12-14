import {transactionID} from '../../sdk/transaction-id.mjs';

const maxHistory = 12;
const delays = [0, 1500, 2500, 4000, 6500, 10000, 15000];

function text(tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

function transactionLink(entry) {
  const url = new URL(location.origin);
  url.searchParams.set('tx', entry.hash);
  url.searchParams.set('tx-chain', entry.chain);
  url.hash = 'transactions';
  return url.href;
}

export function transactionTracker({config, read, refresh}) {
  const form = document.getElementById('transaction-lookup');
  const list = document.getElementById('transaction-list');
  const notice = document.getElementById('transaction-notice');
  const key = 'livinggraph-transactions:' + config.chain + ':' + config.realms.model + ':' + config.realms.dataset;
  const checking = new Set();
  let entries = [];

  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(saved)) {
      entries = saved.slice(0, maxHistory).filter(entry => entry?.chain === config.chain &&
        typeof entry.hash === 'string' && /^[\dA-F]{64}$/.test(entry.hash))
        .map(({hash, chain, label}) => ({hash, chain,
          label: typeof label === 'string' ? label.slice(0, 80) : 'Tracked transaction', status: 'unchecked'}));
    }
  } catch {
    // Tracking still works for this page if local storage is unavailable.
  }

  function remember() {
    try { localStorage.setItem(key, JSON.stringify(entries.map(({hash, chain, label}) => ({hash, chain, label})))); }
    catch { /* A share link still works without browser storage. */ }
  }

  function render() {
    list.replaceChildren();
    for (const entry of entries) {
      const row = document.createElement('li');
      const details = document.createElement('div');
      const link = text('a', entry.hash.slice(0, 12) + '…' + entry.hash.slice(-8));
      link.href = transactionLink(entry);
      link.title = entry.hash;
      link.setAttribute('aria-label', 'Transaction ' + entry.hash);
      const status = text('p', entry.summary ?? 'Ready to check on ' + entry.chain + '.');
      status.className = 'tx-state ' + entry.status;
      status.setAttribute('role', 'status');
      details.append(text('strong', entry.label), link, status);
      for (const event of entry.events ?? []) {
        if (event.type === 'ExecutionRecorded' && /^[1-9]\d*$/.test(event.run)) {
          const run = text('a', 'Open recorded run ' + event.run + ' · v' + event.version);
          const url = new URL(location.origin);
          url.searchParams.set('object', 'run:' + event.run);
          url.searchParams.set('chain', entry.chain);
          url.searchParams.set('realm', event.realm);
          url.hash = 'explorer';
          run.href = url.href;
          details.append(run);
        } else if (event.type === 'DatasetPublished') {
          details.append(text('p', event.dataset + ' · v' + event.version));
        } else if (event.type === 'ModelPublished') {
          details.append(text('p', event.model + ' · ' + event.algorithm));
        }
      }
      const recheck = text('button', 'Check status');
      recheck.type = 'button';
      recheck.className = 'quiet';
      recheck.disabled = checking.has(entry.hash);
      recheck.addEventListener('click', () => check(entry, false));
      row.append(details, recheck);
      list.append(row);
    }
  }

  async function check(entry, poll) {
    if (checking.has(entry.hash)) return;
    checking.add(entry.hash);
    entry.summary = 'Checking ' + config.chain + '…';
    render();
    try {
      for (const delay of poll ? delays : [0]) {
        if (delay) await new Promise(resolve => setTimeout(resolve, delay));
        const receipt = await read('/api/transaction?' + new URLSearchParams({hash: entry.hash}));
        if (receipt.hash !== entry.hash || receipt.chain !== entry.chain) throw new Error('Receipt scope mismatch.');
        entry.status = receipt.status;
        entry.events = receipt.events;
        if (receipt.status === 'confirmed' || receipt.status === 'failed') {
          entry.summary = receipt.status === 'confirmed' ?
            'Confirmed at block ' + receipt.height + '.' :
            'Execution failed at block ' + receipt.height + '. ' + (receipt.failure ?? '');
          if (receipt.status === 'confirmed' && entry.submitted) refresh();
          return;
        }
        entry.summary = entry.submitted ? 'Submitted. Awaiting confirmation on ' + entry.chain + '.' :
          'Not found on ' + entry.chain + ' yet.';
        render();
      }
    } catch {
      entry.status = 'unavailable';
      entry.summary = 'Confirmation is currently unavailable. Check this hash again.';
    } finally {
      checking.delete(entry.hash);
      render();
    }
  }

  function track(input, label = 'Tracked transaction', submitted = false) {
    const {hex: hash} = transactionID(input);
    let entry = entries.find(item => item.hash === hash);
    if (!entry) {
      entry = {chain: config.chain, hash, label, submitted,
        status: submitted ? 'submitted' : 'unchecked'};
    }
    entries = [entry, ...entries.filter(item => item.hash !== hash)].slice(0, maxHistory);
    remember();
    render();
    void check(entry, submitted);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      track(new FormData(form).get('hash'));
      notice.textContent = '';
      form.reset();
    } catch (error) {
      notice.textContent = error.message;
    }
  });
  const link = new URLSearchParams(location.search);
  if (link.has('tx')) {
    if (link.get('tx-chain') !== config.chain) notice.textContent = 'This link belongs to another chain.';
    else {
      try { track(link.get('tx')); }
      catch (error) { notice.textContent = error.message; }
    }
  } else if (entries.length) void check(entries[0], false);
  render();
  return {track};
}
