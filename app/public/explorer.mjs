import {read} from './read.mjs';

const find = id => document.getElementById(id);
const kinds = ['dataset', 'model', 'run'];
const labels = {dataset: 'Datasets', model: 'Models', run: 'Recorded runs'};
const query = new URLSearchParams(location.search);
let selection = query.get('object');
let selectedChain = query.get('chain');
let selectedRealm = query.get('realm');
let selectedVersion = query.get('version');
const discovered = new Map();
let data;
let graphView = true;
const nodeButtons = new Map();
const canvas = document.querySelector('#graph canvas');
const preference = matchMedia('(prefers-color-scheme: dark)');
let graphSignature;
let refreshing = false;

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  find('theme').textContent = theme === 'dark' ? 'Light' : 'Dark';
  find('theme').setAttribute('aria-label', 'Switch to ' + find('theme').textContent.toLowerCase() + ' theme');
  drawEdges();
  document.dispatchEvent(new Event('livinggraph:theme'));
}

find('theme').addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('livinggraph-theme', theme);
  setTheme(theme);
});
preference.addEventListener('change', event => {
  if (!localStorage.getItem('livinggraph-theme')) setTheme(event.matches ? 'dark' : 'light');
});

function el(tag, content, className) {
  const item = document.createElement(tag);
  if (content !== undefined) item.textContent = content;
  if (className) item.className = className;
  return item;
}

function idFor(kind, id) {
  return kind + ':' + id;
}

function titleFor(kind, item) {
  return kind === 'run' ? 'Run ' + item.id : item.id;
}

function realmFor(kind) {
  return kind === 'dataset' ? data.realms.dataset : data.realms.model;
}

function itemFor(kind, id) {
  return data[kind + 's'].find(item => String(item.id) === String(id)) ?? discovered.get(idFor(kind, id));
}

function showObject(key, version) {
  selection = key;
  selectedVersion = version;
  const url = new URL(location.href);
  selectedChain = data.chain;
  selectedRealm = realmFor(key.split(':')[0]);
  url.searchParams.set('object', key);
  url.searchParams.set('chain', selectedChain);
  url.searchParams.set('realm', selectedRealm);
  url.hash = 'explorer';
  if (version) url.searchParams.set('version', version);
  else url.searchParams.delete('version');
  history.replaceState(null, '', url);
  for (const [id, button] of nodeButtons) button.setAttribute('aria-pressed', String(id === key));
  inspect();
}

function makeNode(kind, item) {
  const key = idFor(kind, item.id);
  const button = el('button', undefined, 'node');
  button.type = 'button';
  button.setAttribute('aria-pressed', String(key === selection));
  const shape = el('span', undefined, 'shape ' + kind);
  shape.setAttribute('aria-hidden', 'true');
  button.append(shape, el('span', titleFor(kind, item)));
  button.addEventListener('click', () => showObject(key));
  nodeButtons.set(key, button);
  return button;
}

function render() {
  if (!data) return;
  const search = find('search').value.trim().toLowerCase();
  const hasData = kinds.some(kind => data[kind + 's'].length);
  find('graph-view').setAttribute('aria-pressed', String(graphView));
  find('list-view').setAttribute('aria-pressed', String(!graphView));
  const groups = kinds.map(kind => [kind, data[kind + 's'].filter(item =>
    Object.values(item).some(value => value !== null && String(value).toLowerCase().includes(search)))]);
  const matched = groups.some(([, items]) => items.length);
  find('graph').hidden = !graphView || !matched;
  find('legend').hidden = find('graph').hidden;
  find('list').hidden = graphView || !matched;
  const root = find(graphView ? 'nodes' : 'list');
  root.replaceChildren();
  nodeButtons.clear();
  if (matched) {
    for (const [kind, items] of groups) {
      if (!graphView && !items.length) continue;
      const group = el('section', undefined, 'column');
      group.append(el('h3', labels[kind]));
      if (graphView) {
        group.append(...items.map(item => makeNode(kind, item)));
      } else {
        const list = el('ul');
        for (const item of items) {
          const row = el('li');
          row.append(makeNode(kind, item));
          list.append(row);
        }
        group.append(list);
      }
      root.append(group);
    }
  }
  find('notice').textContent = matched ? '' : hasData ? 'No contributions match this search.' :
    'The configured realms are live. Publish a dataset in Gnoweb to start the graph.';
  drawEdges();
}

function drawEdges() {
  const graph = find('graph');
  if (!data || graph.hidden) return;
  const bounds = graph.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  canvas.style.width = bounds.width + 'px';
  canvas.style.height = bounds.height + 'px';
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(ratio, ratio);
  ctx.strokeStyle = getComputedStyle(graph).getPropertyValue('--edge').trim();
  ctx.lineWidth = 1.25;

  function link(first, second, fork = false) {
    const a = nodeButtons.get(first)?.getBoundingClientRect();
    const b = nodeButtons.get(second)?.getBoundingClientRect();
    if (!a || !b) return;
    const startX = a.right - bounds.left;
    const endX = (fork ? b.right : b.left) - bounds.left;
    const startY = (a.top + a.bottom) / 2 - bounds.top;
    const endY = (b.top + b.bottom) / 2 - bounds.top;
    const curve = fork ? 12 : Math.max(2, (endX - startX) / 2);
    ctx.setLineDash(fork ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(startX + curve, startY, endX + (fork ? curve : -curve), endY, endX, endY);
    ctx.stroke();
  }
  for (const entry of data.models) {
    const id = idFor('model', entry.id);
    link(idFor('dataset', entry.dataset), id);
    if (entry.parent) link(idFor('model', entry.parent), id, true);
  }
  for (const run of data.runs) link(idFor('model', run.model), idFor('run', run.id));
}

function property(list, label, value) {
  list.append(el('dt', label), el('dd', value));
}

function reference(list, label, kind, id, version) {
  list.append(el('dt', label));
  const value = el('dd');
  const button = el('button', titleFor(kind, {id}), 'quiet');
  button.type = 'button';
  button.addEventListener('click', () => showObject(idFor(kind, id), version));
  value.append(button);
  list.append(value);
}

function readRevision(id, version, height) {
  return read('/api/revision?' + new URLSearchParams({id, version, height}));
}

function inspect() {
  const aside = find('inspector');
  const [kind, id] = (selection ?? '').split(':');
  if (!data || !kinds.includes(kind) || !id) {
    aside.replaceChildren(el('h3', 'Inspect a contribution'),
      el('p', 'Choose a dataset, model or recorded run to open its details.'));
    return;
  }
  if ((selectedChain && selectedChain !== data.chain) || (selectedRealm && selectedRealm !== realmFor(kind))) {
    aside.replaceChildren(el('h3', 'Different deployment'),
      el('p', 'This contribution link points to another chain or realm. Open it on the matching LivingGraph deployment.'));
    return;
  }
  const item = itemFor(kind, id);
  if (!item) {
    const pending = selection;
    const observed = data;
    aside.replaceChildren(el('h3', 'Reading contribution'), el('p', 'Looking up the exact identifier in Gno.'));
    read('/api/object?' + new URLSearchParams({kind, id})).then(result => {
      if (selection !== pending || data !== observed) return;
      if (result.chain !== data.chain || result.realm !== realmFor(kind)) throw new Error('The contribution deployment changed.');
      discovered.set(pending, result.item);
      for (const entry of result.related) discovered.set(idFor(entry.kind, entry.item.id), entry.item);
      inspect();
    }).catch(error => {
      if (selection === pending && data === observed) {
        aside.replaceChildren(el('h3', 'Contribution unavailable'), el('p', error.message));
      }
    });
    return;
  }
  const detail = el('dl');
  aside.replaceChildren(el('p', kind === 'run' ? 'Recorded run' : kind === 'dataset' ? 'Dataset' : 'Model', 'eyebrow'),
    el('h3', titleFor(kind, item)), detail);
  if (kind === 'dataset') {
    property(detail, 'Owner', item.owner);
    property(detail, 'Latest revision', 'v' + item.latest);
    const form = el('form');
    const label = el('label', 'Dataset version ');
    const input = el('input');
    input.type = 'number';
    input.min = '1';
    input.max = item.latest;
    const pinned = /^[1-9]\d*$/.test(selectedVersion) && Number(selectedVersion) <= item.latest;
    input.value = pinned ? selectedVersion : item.latest;
    input.required = true;
    label.append(input);
    const submit = el('button', 'Read revision', 'quiet');
    const result = el('output');
    result.setAttribute('aria-live', 'polite');
    form.append(label, submit, result);
    async function loadRevision() {
      submit.disabled = true;
      result.textContent = 'Reading revision…';
      try {
        const revision = await readRevision(item.id, input.value, data.height);
        result.textContent = 'v' + revision.version + ' · ' + revision.values.join(', ');
      } catch (error) {
        result.textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      void loadRevision();
    });
    aside.append(form);
    if (pinned) void loadRevision();
  } else if (kind === 'model') {
    property(detail, 'Author', item.owner);
    property(detail, 'Method', item.algorithm === 'mean' ? 'Arithmetic mean' : 'Highest observation');
    reference(detail, 'Dataset', 'dataset', item.dataset);
    if (item.parent) reference(detail, 'Forked from', 'model', item.parent);
    for (const run of data.runs.filter(run => run.model === item.id)) {
      reference(detail, 'Recorded at v' + run.version, 'run', run.id);
    }
  } else {
    property(detail, 'Executed by', item.runner);
    property(detail, 'Result', (item.milli / 1000).toFixed(3));
    property(detail, 'Pinned version', 'v' + item.version);
    reference(detail, 'Model', 'model', item.model);
    addRealmReplay(aside, item);
    const method = itemFor('model', item.model);
    if (method) {
      reference(detail, 'Input dataset', 'dataset', method.dataset, item.version);
      addReplay(aside, item, method);
      addComparison(aside, item, method);
    }
  }
}

function addRealmReplay(aside, run) {
  const button = el('button', 'Replay in Gno', 'quiet');
  button.type = 'button';
  const result = el('output');
  result.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    button.disabled = true;
    result.className = '';
    result.textContent = 'Replaying in the Gno realm…';
    try {
      const replay = await read('/api/replay?' + new URLSearchParams({id: run.id}));
      const matches = replay.matches && replay.version === run.version && replay.milli === run.milli;
      result.className = matches ? 'verified' : 'error';
      result.textContent = (replay.milli / 1000).toFixed(3) + ' · ' +
        (matches ? 'Gno matched recorded run' : 'Gno returned a different result or revision');
    } catch (error) {
      result.className = 'error';
      result.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
  aside.append(button, result);
}

function addReplay(aside, run, method) {
  const button = el('button', 'Reproduce in browser', 'quiet');
  button.type = 'button';
  const result = el('output');
  result.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    button.disabled = true;
    result.className = '';
    result.textContent = 'Reading pinned inputs…';
    try {
      const {values} = await readRevision(method.dataset, run.version, data.height);
      const milli = method.algorithm === 'peak' ? Math.max(...values) * 1000 :
        Math.trunc(values.reduce((sum, value) => sum + value, 0) * 1000 / values.length);
      result.className = milli === run.milli ? 'verified' : 'error';
      result.textContent = (milli / 1000).toFixed(3) +
        (milli === run.milli ? ' · Matches recorded run' : ' · Differs from recorded run');
    } catch (error) {
      result.className = 'error';
      result.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
  aside.append(button, result, el('small', 'Recalculated in your browser from the on-chain dataset revision.'));
}

function addComparison(aside, run, method) {
  const modelByID = new Map(data.models.map(model => [model.id, model]));
  const candidates = data.runs.filter(other => {
    const alternative = modelByID.get(other.model);
    return other.version === run.version && alternative?.dataset === method.dataset && alternative.id !== method.id;
  });
  if (!candidates.length) return;
  const label = el('label', 'Compare methods on v' + run.version);
  const select = el('select');
  select.append(el('option', 'Choose a recorded run'));
  for (const other of candidates) {
    const option = el('option', other.model + ' · Run ' + other.id);
    option.value = other.id;
    select.append(option);
  }
  const result = el('output');
  result.setAttribute('aria-live', 'polite');
  select.addEventListener('change', () => {
    const selected = candidates.find(other => String(other.id) === select.value);
    result.replaceChildren();
    if (!selected) return;
    const comparison = el('dl');
    property(comparison, method.id, (run.milli / 1000).toFixed(3));
    property(comparison, selected.model, (selected.milli / 1000).toFixed(3));
    property(comparison, 'Difference (selected − current)', ((selected.milli - run.milli) / 1000).toFixed(3));
    result.append(comparison);
  });
  const section = el('section', undefined, 'comparison');
  label.append(select);
  section.append(label, result);
  aside.append(section);
}

async function refresh(background = false) {
  if (refreshing) return;
  refreshing = true;
  const button = find('refresh');
  if (!background) {
    button.disabled = true;
    find('notice').textContent = 'Reading LivingGraph realms…';
  }
  try {
    const next = await read('/api/graph');
    const signature = JSON.stringify([next.chain, next.realms, next.datasets, next.models, next.runs]);
    const changed = signature !== graphSignature;
    if (changed) data = next;
    else data.height = next.height;
    find('network').textContent = data.chain + ' · Node height ' + data.height;
    find('network').title = 'Showing up to twenty objects per category';
    document.dispatchEvent(new CustomEvent('livinggraph:height', {detail: {chain: data.chain, height: data.height}}));
    if (changed) {
      graphSignature = signature;
      discovered.clear();
      document.dispatchEvent(new CustomEvent('livinggraph:graph', {detail: data}));
    } else if (background) {
      return;
    }
  } catch (error) {
    if (background && data) {
      find('network').textContent = data.chain + ' · Last read at block ' + data.height;
      document.dispatchEvent(new Event('livinggraph:stale'));
      return;
    }
    data = undefined;
    graphSignature = undefined;
    document.dispatchEvent(new CustomEvent('livinggraph:graph', {detail: null}));
    nodeButtons.clear();
    find('network').textContent = 'Network unavailable';
    find('notice').textContent = error.message;
    find('graph').hidden = true;
    find('list').hidden = true;
    find('legend').hidden = true;
  } finally {
    refreshing = false;
    button.disabled = false;
  }
  render();
  inspect();
}

find('graph-view').addEventListener('click', () => { graphView = true; render(); });
find('list-view').addEventListener('click', () => { graphView = false; render(); });
find('search').addEventListener('input', render);
find('refresh').addEventListener('click', () => refresh());
document.addEventListener('livinggraph:refresh', () => refresh());
document.addEventListener('livinggraph:inspect', ({detail}) => {
  if (!data || !kinds.includes(detail.kind)) return;
  showObject(idFor(detail.kind, detail.id), detail.version);
  const heading = find('explorer-heading');
  heading.setAttribute('tabindex', '-1');
  heading.focus({preventScroll: true});
  find('explorer').scrollIntoView();
});
setInterval(() => { if (!document.hidden) void refresh(true); }, 20000);
new ResizeObserver(drawEdges).observe(find('graph'));
setTheme(localStorage.getItem('livinggraph-theme') ?? (preference.matches ? 'dark' : 'light'));
read('/api/config').then(config => {
  for (const [name, url] of [['datasets-link', config.datasetURL], ['models-link', config.modelURL]]) {
    find(name).href = url;
    find(name).hidden = false;
  }
}).catch(() => {});
refresh();
