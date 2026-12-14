import {read} from './read.mjs';

const byId = id => document.getElementById(id);
const plot = byId('story-plot');
const nodes = byId('story-nodes');
const controls = [...byId('story-controls').querySelectorAll('button')];
const play = byId('story-play');
const canvas = byId('story-canvas');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const buttons = new Map();
let graph;
let trail;
let chapter = 'latest';
let playback;
let diagramLines = [];
let animation;
let chartRequest = 0;
let replayRequest = 0;
let observed = false;

const format = milli => (milli / 1000).toFixed(3);
const methodName = model => model?.algorithm === 'peak' ? 'Peak' : 'Mean';
const latestOrder = (a, b) => b.version - a.version || b.id - a.id;

export function chooseTrail(data) {
  let best;
  for (const model of data.models) {
    const dataset = data.datasets.find(item => item.id === model.dataset);
    if (!dataset) continue;
    const [latest, ...prior] = data.runs.filter(run => run.model === model.id).sort(latestOrder);
    if (!latest) continue;
    const historical = prior.find(run => run.version < latest.version) ?? null;
    const fork = data.runs.find(run => run.version === latest.version && data.models.some(candidate =>
      candidate.id === run.model && candidate.parent === model.id && candidate.dataset === dataset.id)) ?? null;
    const forkModel = fork && data.models.find(candidate => candidate.id === fork.model);
    const rank = 4 * Number(latest.version === dataset.latest) + 2 * Number(Boolean(historical)) + 3 * Number(Boolean(fork));
    if (!best || rank > best.rank || (rank === best.rank && latest.id > best.latest.id)) {
      best = {dataset, model, latest, historical, fork, forkModel, rank};
    }
  }
  return best;
}

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function target(kind, id, version) {
  const url = new URL(location.href);
  url.searchParams.set('object', kind + ':' + id);
  url.searchParams.set('chain', graph.chain);
  url.searchParams.set('realm', kind === 'dataset' ? graph.realms.dataset : graph.realms.model);
  if (version) url.searchParams.set('version', version);
  else url.searchParams.delete('version');
  url.hash = 'explorer';
  return url;
}

function openObject(event, kind, id, version) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  document.dispatchEvent(new CustomEvent('livinggraph:inspect', {detail: {kind, id, version}}));
}

function plotNode(key, kind, id, label, value, x, y, version) {
  const link = node('a', undefined, 'plot-node plot-' + kind);
  link.style.setProperty('--x', x + '%');
  link.style.setProperty('--y', y + '%');
  link.href = target(kind, id, version);
  link.setAttribute('aria-label', 'Inspect ' + label + ' · ' + value);
  link.append(node('span', label, 'node-label'), node('strong', value));
  link.addEventListener('click', event => openObject(event, kind, id, version));
  nodes.append(link);
  buttons.set(key, link);
}

function buildDiagram() {
  buttons.clear();
  nodes.replaceChildren();
  if (!trail) return;
  const {dataset, model, latest, historical, fork, forkModel} = trail;
  plotNode('input', 'dataset', dataset.id, 'Pinned input', 'v' + latest.version, 5, historical ? 69 : 48, latest.version);
  if (historical) plotNode('older', 'dataset', dataset.id, 'Earlier input', 'v' + historical.version, 5, 28, historical.version);
  plotNode('main', 'model', model.id, model.algorithm === 'peak' ? 'Peak model' : 'Mean model', model.id, 38, fork ? 39 : 48);
  if (fork) plotNode('fork-model', 'model', forkModel.id, 'Fork · ' + methodName(forkModel), forkModel.id, 38, 76);
  plotNode('latest', 'run', latest.id, 'Run ' + latest.id, format(latest.milli), 72, historical || fork ? 49 : 48);
  if (historical) plotNode('history', 'run', historical.id, 'Run ' + historical.id, format(historical.milli), 72, 20);
  if (fork) plotNode('fork-run', 'run', fork.id, 'Run ' + fork.id, format(fork.milli), 72, 79);
  diagramLines = [
    {from: 'older', to: 'main', mode: ['history']},
    {from: 'input', to: 'main', mode: ['latest', 'compare']},
    {from: 'main', to: 'history', mode: ['history']},
    {from: 'main', to: 'latest', mode: ['latest', 'compare']},
    {from: 'input', to: 'fork-model', mode: ['compare'], fork: true},
    {from: 'fork-model', to: 'fork-run', mode: ['compare'], fork: true},
  ].filter(({from, to}) => buttons.has(from) && buttons.has(to));
}

function paint(time = 0) {
  animation = undefined;
  if (!trail || !observed) return;
  const bounds = plot.getBoundingClientRect();
  const density = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(bounds.width * density) || canvas.height !== Math.round(bounds.height * density)) {
    canvas.width = Math.round(bounds.width * density);
    canvas.height = Math.round(bounds.height * density);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, bounds.width, bounds.height);
  const styles = getComputedStyle(plot);
  for (const [index, line] of diagramLines.entries()) {
    const a = buttons.get(line.from).getBoundingClientRect();
    const b = buttons.get(line.to).getBoundingClientRect();
    const x1 = a.right - bounds.left;
    const x2 = b.left - bounds.left;
    const y1 = a.top + a.height / 2 - bounds.top;
    const y2 = b.top + b.height / 2 - bounds.top;
    const middle = (x1 + x2) / 2;
    const active = line.mode.includes(chapter);
    const color = styles.getPropertyValue(line.fork ? '--plot-fork' : '--plot-live').trim();
    ctx.strokeStyle = active ? color : styles.getPropertyValue('--plot-dim').trim();
    ctx.lineWidth = active ? 1.7 : 1;
    ctx.setLineDash(line.fork ? [4, 4] : []);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(middle, y1, middle, y2, x2, y2);
    ctx.stroke();
    if (active && !motion.matches) {
      const t = ((time / 2150 + index * .24) % 1 + 1) % 1;
      const u = 1 - t;
      const x = u ** 3 * x1 + 3 * u * t * middle + t ** 3 * x2;
      const y = u ** 3 * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

let lastFrame = 0;
function frame(time) {
  if (time - lastFrame >= 24) {
    lastFrame = time;
    paint(time);
  }
  if (!document.hidden && !motion.matches && observed && trail) animation = requestAnimationFrame(frame);
}

function resetCanvas() {
  if (animation !== undefined) cancelAnimationFrame(animation);
  paint();
  if (!document.hidden && !motion.matches && observed && trail) animation = requestAnimationFrame(frame);
}

new IntersectionObserver(([entry]) => { observed = entry.isIntersecting; resetCanvas(); }).observe(plot);
new ResizeObserver(resetCanvas).observe(plot);
motion.addEventListener('change', resetCanvas);
document.addEventListener('visibilitychange', resetCanvas);
document.addEventListener('livinggraph:theme', resetCanvas);

function networkName(chain) {
  if (chain === 'gnoland-1') return 'Gno mainnet';
  if (chain === 'onyx-1') return 'Onyx testnet';
  if (chain === 'dev' || chain.startsWith('livinggraph-')) return 'Local devnet';
  return chain;
}

function entry(label, value, tone) {
  const element = node('div', undefined, 'story-value' + (tone ? ' ' + tone : ''));
  element.append(node('strong', format(value)), node('span', label));
  return element;
}

function showBars(values) {
  const chart = byId('evidence-chart');
  chart.classList.toggle('signed', values.some(value => value < 0));
  const scale = Math.max(1, ...values.map(Math.abs));
  chart.replaceChildren(...values.map(value => {
    const slot = node('span', undefined, value < 0 ? 'negative' : 'positive');
    const bar = node('i');
    bar.style.setProperty('--size', Math.max(3, Math.abs(value) / scale * 100) + '%');
    slot.append(bar);
    return slot;
  }));
}

async function showRevision(version) {
  const request = ++chartRequest;
  const {dataset} = trail;
  byId('evidence-title').textContent = dataset.id;
  byId('evidence-revision').textContent = 'v' + version;
  byId('evidence-values').textContent = 'Reading revision v' + version + '…';
  byId('evidence-chart').replaceChildren();
  byId('evidence-open').hidden = false;
  byId('evidence-open').href = target('dataset', dataset.id, version);
  byId('evidence-open').onclick = event => openObject(event, 'dataset', dataset.id, version);
  try {
    const revision = await read('/api/revision?' + new URLSearchParams({id: dataset.id, version, height: graph.height}));
    if (chartRequest !== request) return;
    showBars(revision.values);
    byId('evidence-values').textContent = 'Observations · ' + revision.values.join(', ');
  } catch (error) {
    if (chartRequest === request) byId('evidence-values').textContent = error.message;
  }
}

async function replay(run) {
  const request = ++replayRequest;
  const caption = byId('story-caption');
  try {
    const result = await read('/api/replay?' + new URLSearchParams({id: run.id}));
    if (request !== replayRequest || chapter !== 'history') return;
    const matches = result.matches && result.version === run.version && result.milli === run.milli;
    caption.textContent = matches ? 'Gno recomputed the same result from revision v' + run.version + '.' :
      'Gno returned a different result or revision. Inspect the recorded run.';
    byId('story-result-label').textContent = matches ? 'Replay matched in Gno' : 'Replay differs';
    byId('story-announcement').textContent = caption.textContent;
  } catch (error) {
    if (request === replayRequest && chapter === 'history') {
      caption.textContent = error.message;
      byId('story-result-label').textContent = 'Replay unavailable';
    }
  }
}

function choose(mode) {
  if (!trail) return;
  chapter = mode;
  replayRequest++;
  const {latest, historical, fork, model, forkModel, dataset} = trail;
  const run = mode === 'history' ? historical : latest;
  const values = byId('story-values');
  const caption = byId('story-caption');
  let finished;
  switch (mode) {
    case 'history':
      byId('story-result-label').textContent = 'Replaying in Gno';
      values.replaceChildren(entry(methodName(model) + ' · v' + run.version, run.milli));
      caption.textContent = 'Reopening the exact input to Run ' + run.id + '…';
      finished = replay(run);
      break;
    case 'compare':
      byId('story-result-label').textContent = 'Same input · v' + run.version;
      values.replaceChildren(entry(methodName(model), run.milli), entry(methodName(forkModel), fork.milli, 'fork-value'));
      caption.textContent = fork.milli === run.milli ? 'Both methods give the same result on this revision.' :
        'Two methods, one revision. The fork changes the result by ' + format(fork.milli - run.milli) + '.';
      break;
    default:
      byId('story-result-label').textContent = 'Latest recorded result';
      values.replaceChildren(entry(methodName(model) + ' · v' + run.version, run.milli));
      caption.textContent = run.version === dataset.latest ?
        'This run uses the current revision. Earlier runs keep the inputs they used.' :
        'This run used v' + run.version + '. A newer revision, v' + dataset.latest + ', is available.';
  }
  const open = byId('story-open');
  open.hidden = false;
  open.href = target('run', run.id);
  open.onclick = event => openObject(event, 'run', run.id);
  const activeKeys = mode === 'history' ? ['older', 'main', 'history'] :
    mode === 'compare' ? ['input', 'main', 'latest', 'fork-model', 'fork-run'] : ['input', 'main', 'latest'];
  for (const [key, item] of buttons) item.classList.toggle('active', activeKeys.includes(key));
  for (const button of controls) button.setAttribute('aria-pressed', String(button.dataset.story === mode));
  byId('story-announcement').textContent = byId('story-result-label').textContent + '. ' + caption.textContent;
  resetCanvas();
  void showRevision(run.version);
  return finished;
}

function ledger() {
  const list = byId('story-ledger');
  const {historical, latest, fork, model, forkModel} = trail;
  list.replaceChildren();
  for (const run of [historical, latest, fork].filter(Boolean)) {
    const method = run === fork ? forkModel : model;
    const item = node('li');
    const link = node('a');
    link.href = target('run', run.id);
    link.append(node('span', 'Run ' + run.id, 'ledger-index'),
      node('span', method.id + ' · v' + run.version), node('strong', format(run.milli)), node('span', '↗', 'ledger-arrow'));
    link.addEventListener('click', event => openObject(event, 'run', run.id));
    item.append(link);
    list.append(item);
  }
  byId('evidence-status').textContent = '';
}

function stop() {
  clearTimeout(playback?.timer);
  playback = undefined;
  play.setAttribute('aria-label', 'Play the walkthrough');
  play.replaceChildren('Play the walkthrough ', node('span', '▶'));
}

play.addEventListener('click', () => {
  if (playback) { stop(); return; }
  const modes = ['latest', 'history', 'compare'].filter(mode => !controls.find(button => button.dataset.story === mode).disabled);
  const current = playback = {};
  let index = 0;
  play.setAttribute('aria-label', 'Pause walkthrough');
  play.replaceChildren('Pause walkthrough ', node('span', 'Ⅱ'));
  async function advance() {
    await choose(modes[index++]);
    if (playback !== current) return;
    if (index < modes.length) current.timer = setTimeout(advance, 3200);
    else stop();
  }
  void advance();
});

for (const button of controls) button.addEventListener('click', () => { stop(); choose(button.dataset.story); });

document.addEventListener('livinggraph:graph', event => {
  graph = event.detail;
  const source = byId('story-source');
  source.dataset.state = graph ? 'live' : 'unavailable';
  source.textContent = graph ? networkName(graph.chain) + ' · Block ' + graph.height : 'Network unavailable';
  stop();
  trail = graph && chooseTrail(graph);
  play.disabled = !trail || !(trail.historical || trail.fork);
  for (const button of controls) {
    button.disabled = !trail || (button.dataset.story === 'history' && !trail.historical) ||
      (button.dataset.story === 'compare' && !trail.fork);
  }
  byId('story-empty').hidden = Boolean(trail);
  if (trail) {
    byId('story-title').textContent = trail.dataset.id;
    buildDiagram();
    ledger();
    choose('latest');
    return;
  }
  chartRequest++;
  replayRequest++;
  nodes.replaceChildren();
  canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  byId('story-title').textContent = graph ? 'No complete trail in view' : 'Gno connection unavailable';
  byId('story-empty').textContent = graph ?
    'Open the explorer to see available records, or record a run against a published dataset.' :
    'The configured Gno realms could not be read. Refresh the explorer to retry.';
  byId('story-result-label').textContent = 'Recorded result';
  byId('story-values').textContent = '—';
  byId('story-caption').textContent = '';
  byId('story-open').hidden = true;
  byId('evidence-title').textContent = 'Dataset revision';
  byId('evidence-revision').textContent = '';
  byId('evidence-chart').replaceChildren();
  byId('evidence-values').textContent = 'Inputs will appear with a recorded run.';
  byId('evidence-open').hidden = true;
  byId('story-ledger').replaceChildren();
  byId('evidence-status').textContent = 'Waiting for a recorded run.';
});

document.addEventListener('livinggraph:height', ({detail}) => {
  if (!graph || graph.chain !== detail.chain) return;
  graph.height = detail.height;
  const source = byId('story-source');
  source.dataset.state = 'live';
  source.textContent = networkName(graph.chain) + ' · Block ' + graph.height;
});

document.addEventListener('livinggraph:stale', () => {
  if (!graph) return;
  const source = byId('story-source');
  source.dataset.state = 'unavailable';
  source.textContent = 'Last read · Block ' + graph.height;
});
