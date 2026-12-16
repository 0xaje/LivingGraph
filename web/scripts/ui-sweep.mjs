// Sweeps every route at three widths in both themes: horizontal overflow, axe WCAG 2.2 AA and page errors.
// Usage: LIVINGGRAPH_BROWSER_EXECUTABLE=/path/to/chrome node scripts/ui-sweep.mjs [baseURL]
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {chromium} from 'playwright-core';

const base = process.argv[2] ?? 'http://localhost:3000';
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
// A real contributor on this chain (signers are random per development chain): the runner of run 1.
const runner = await fetch(`${base}/api/object?kind=run&id=1`).then(r => r.json()).then(j => j.item?.runner).catch(() => null);
const routes = (process.env.ROUTES ?? [
  '/', '/records', '/atlas', '/atlas?view=list', '/compare?a=1&b=3', '/contribute', '/receipts', '/me',
  '/r/dev/1', '/cr/dev/1', '/d/dev/us-payrolls-2025', '/d/dev/us-payrolls-2025/v/2', '/m/dev/payrolls-mean', '/c/dev/jobs-added-2025',
  ...(runner ? [`/u/${runner}`] : []), '/developers', '/methodology', '/evidence', '/status', '/brand',
  '/about', '/security', '/legal/terms', '/legal/privacy', '/no-such-page', '/embed/r/dev/1',
].join(',')).split(',');
const widths = [360, 768, 1440];
const themes = ['dark', 'light'];

const browser = await chromium.launch({executablePath: process.env.LIVINGGRAPH_BROWSER_EXECUTABLE, headless: true});
const problems = [];
let checks = 0;
try {
  for (const theme of themes) for (const width of widths) {
    const context = await browser.newContext({viewport: {width, height: 900}, reducedMotion: 'reduce'});
    await context.addInitScript(t => localStorage.setItem('theme', t), theme);
    const page = await context.newPage();
    for (const route of routes) {
      const errors = [];
      const onError = e => errors.push(e.message);
      page.on('pageerror', onError);
      const response = await page.goto(base + route, {waitUntil: 'networkidle', timeout: 60000});
      const expectedStatus = route === '/no-such-page' ? 404 : 200;
      if (response?.status() !== expectedStatus) {
        problems.push(`${theme} ${width} ${route}: HTTP ${response?.status() ?? 'unavailable'}, expected ${expectedStatus}`);
      }
      await page.waitForTimeout(400);
      const result = await page.evaluate(async src => {
        const w = document.documentElement.clientWidth;
        // Scrolls sideways for the visitor?
        scrollTo(9999, scrollY);
        const scrolls = scrollX > 0;
        scrollTo(0, scrollY);
        // Content cut off at the page edge: past the viewport with no clipping or scrolling ancestor of its own.
        const own = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          const st = getComputedStyle(a); if (st.overflowX !== 'visible' || st.position === 'fixed' || st.position === 'absolute') return true; } return false; };
        const offenders = [...document.querySelectorAll('body *')].filter(e => {
          const r = e.getBoundingClientRect();
          return r.width && r.right > w + 1 && !e.closest('[aria-hidden=true],svg,.sr-only') && !own(e);
        }).slice(0, 3).map(e => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 50)}`);
        const overflow = scrolls || offenders.length > 0;
        if (!window.axe) eval(src);
        const r = await window.axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']}});
        return {overflow, offenders, theme: document.documentElement.className,
          violations: r.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`)};
      }, axe);
      page.off('pageerror', onError);
      checks++;
      const where = `${theme} ${width} ${route}`;
      if (!result.theme.includes(theme)) problems.push(`${where}: theme not applied (${result.theme})`);
      if (result.overflow) problems.push(`${where}: horizontal overflow ${result.offenders.join(', ')}`);
      for (const v of result.violations) problems.push(`${where}: ${v}`);
      for (const e of errors) problems.push(`${where}: page error ${e}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(`${checks} page checks, ${problems.length} problems`);
for (const p of [...new Set(problems)]) console.log(' -', p);
process.exitCode = problems.length ? 1 : 0;
