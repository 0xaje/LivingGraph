// Render the demo video (docs/VIDEO.md) from scripts/video/film.html.
//
//   LIVINGGRAPH_BROWSER_EXECUTABLE=/path/to/chrome node scripts/video/render.mjs [--stills 5,30,50] [--github]
//
// Needs the shots from capture.mjs in .local/video/shots and ffmpeg on PATH. Every frame is drawn by calling
// window.render(t) and taking a screenshot, so the output is exact and repeatable. The sound bed is synthesized
// here (no third-party audio). Output: .local/video/livinggraph-demo.mp4.
import {spawn} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

const require = createRequire(new URL('../../web/package.json', import.meta.url));
const {chromium} = require('playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../../.local/video');
await mkdir(outDir, {recursive: true});
const args = process.argv.slice(2);
const stillsArg = args.includes('--stills') ? args[args.indexOf('--stills') + 1] : null;
const github = args.includes('--github');
const FPS = 30;

const browser = await chromium.launch({executablePath: process.env.LIVINGGRAPH_BROWSER_EXECUTABLE, headless: true, args: ['--allow-file-access-from-files']});
const page = await browser.newPage({viewport: {width: 1920, height: 1080}, deviceScaleFactor: 1});
await page.goto(pathToFileURL(path.join(here, 'film.html')).href + (github ? '?github=1' : ''), {waitUntil: 'networkidle'});
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? null : new Promise(r => { i.onload = i.onerror = r; })));
});
const duration = await page.evaluate(() => window.DURATION);

if (stillsArg) {
  for (const t of stillsArg.split(',').map(Number)) {
    await page.evaluate(x => window.render(x), t);
    await page.screenshot({path: path.join(outDir, `still-${String(t).replace('.', '_')}.png`)});
    console.log('still', t);
  }
  await browser.close();
  process.exit(0);
}

const wav = path.join(outDir, 'soundtrack.wav');
await writeFile(wav, soundtrack(duration));
const mp4 = path.join(outDir, 'livinggraph-demo.mp4');
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wav,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', mp4], {stdio: ['pipe', 'inherit', 'inherit']});
const frames = Math.round(duration * FPS);
for (let f = 0; f < frames; f++) {
  await page.evaluate(x => window.render(x), f / FPS);
  const buf = await page.screenshot({type: 'jpeg', quality: 94});
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log(`frame ${f}/${frames}`);
}
ff.stdin.end();
await new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exited ' + c))));
await browser.close();
console.log('wrote', mp4);

// ---- Sound: a slow pad, soft hits on cuts, ticks, and a bell on the brand moments. ----
function soundtrack(seconds) {
  const sr = 44100, n = Math.ceil(seconds * sr), L = new Float32Array(n), R = new Float32Array(n);
  const add = (i, l, r = l) => { if (i >= 0 && i < n) { L[i] += l; R[i] += r; } };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // Pad: chords change with the story (problem in minor, product in major, resolve at the end).
  const chords = [[0, [45, 52, 57, 60, 64]], [12, [41, 48, 53, 57, 64]], [23, [48, 55, 60, 64, 67]], [38, [43, 50, 55, 59, 62]],
    [55, [45, 52, 57, 60, 64]], [64, [41, 48, 53, 57, 60]], [79, [48, 55, 60, 64, 67]], [93, [43, 50, 55, 62, 67]], [101, [48, 55, 60, 64, 72]]];
  for (let c = 0; c < chords.length; c++) {
    const [start, notes] = chords[c], end = c + 1 < chords.length ? chords[c + 1][0] : seconds;
    const a = Math.floor(start * sr), b = Math.min(n, Math.floor((end + 1.5) * sr));
    notes.forEach((m, k) => {
      const f = hz(m), detune = 1.003, pan = (k / (notes.length - 1)) * .8 - .4;
      for (let i = a; i < b; i++) {
        const t = (i - a) / sr, len = (b - a) / sr;
        const env = Math.min(1, t / 1.8) * Math.min(1, (len - t) / 1.6);
        const lfo = .75 + .25 * Math.sin(2 * Math.PI * (.11 + k * .03) * (i / sr) + k);
        const s = (Math.sin(2 * Math.PI * f * i / sr) + .6 * Math.sin(2 * Math.PI * f * detune * i / sr) + .12 * Math.sin(4 * Math.PI * f * i / sr)) * env * lfo * .018;
        add(i, s * (1 - pan), s * (1 + pan));
      }
    });
  }
  // Sub hit on each cut.
  const hit = (t, g = 1) => { const a = Math.floor(t * sr); let ph = 0; for (let j = 0; j < sr * .9; j++) { const x = j / sr, f = 38 + 90 * Math.exp(-x * 14); ph += 2 * Math.PI * f / sr; add(a + j, Math.sin(ph) * Math.exp(-x * 5.5) * .34 * g); } };
  // Whoosh: filtered noise swell into a cut.
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  const whoosh = (t, d = .7) => { const a = Math.floor((t - d) * sr); let y = 0; for (let j = 0; j < d * sr; j++) { const x = j / (d * sr); y += (rnd() - y) * (.02 + .25 * x); add(a + j, y * Math.pow(x, 2.2) * .16, -y * Math.pow(x, 2.2) * .16); } };
  const tick = (t, g = 1) => { const a = Math.floor(t * sr); let y = 0; for (let j = 0; j < sr * .05; j++) { y = rnd() - y * .5; add(a + j, y * Math.exp(-j / sr * 120) * .12 * g); } add(a, 0); for (let j = 0; j < sr * .08; j++) add(a + j, Math.sin(2 * Math.PI * 2400 * j / sr) * Math.exp(-j / sr * 60) * .05 * g); };
  const bell = (t, m = 76, g = 1) => { const a = Math.floor(t * sr), f = hz(m); [[1, 1, 1.4], [2.01, .45, 2.2], [3.0, .25, 3], [4.17, .14, 4.5], [5.43, .08, 6]].forEach(([r, amp, dec]) => { for (let j = 0; j < sr * 4; j++) { const x = j / sr; const s = Math.sin(2 * Math.PI * f * r * x) * amp * Math.exp(-x * dec) * .09 * g * Math.min(1, x * 400); add(a + j, s * .9, s); } }); };
  const pluck = (t, m) => { const a = Math.floor(t * sr), f = hz(m); for (let j = 0; j < sr * 1.2; j++) { const x = j / sr; add(a + j, (Math.sin(2 * Math.PI * f * x) + .3 * Math.sin(4 * Math.PI * f * x)) * Math.exp(-x * 4.5) * .07 * Math.min(1, x * 300)); } };

  for (const t of [5, 12, 18, 30, 38, 47, 55, 64, 72, 79, 86, 93, 101]) { whoosh(t); hit(t, .8); }
  hit(7.7, 1.1);                                   // strike-through on 584,000
  [14.5, 14.9, 15.3].forEach(t => tick(t, 1.3));   // "stale" stamps
  [18.2, 19.1, 20.0].forEach(t => tick(t, 1.1));
  bell(25.1, 76, .9); bell(26.3, 81, .5);          // logo
  [31.3, 31.6, 31.9].forEach((t, i) => pluck(t, [64, 67, 71][i]));
  pluck(32.6, 76);
  bell(48.6, 84, .55); bell(48.75, 88, .4);        // replay match
  hit(57.5, .7);                                    // drift delta
  bell(66, 79, .7);                                 // report realm
  pluck(73.5, 72); pluck(73.8, 76);
  [79.4, 80.3, 80.7, 81.1].forEach(t => tick(t));
  [93.6, 94.05, 94.5].forEach(t => hit(t, .45));
  bell(101.4, 72, 1); bell(101.6, 79, .6);          // end card

  // Small room: two cross-fed delays, then fade in and out and soft-limit.
  for (const [d, g] of [[.137, .22], [.211, .16], [.293, .1]]) { const k = Math.floor(d * sr); for (let i = k; i < n; i++) { L[i] += R[i - k] * g; R[i] += L[i - k] * g; } }
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const t = i / sr, fade = Math.min(1, t / 1.5, (seconds - t) / 2.5);
    const s = v => Math.round(Math.tanh(v * 1.6 * fade) * 0.85 * 32767);
    buf.writeInt16LE(s(L[i]), 44 + i * 4); buf.writeInt16LE(s(R[i]), 46 + i * 4);
  }
  return buf;
}
