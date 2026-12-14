// Capture product shots for the demo video from the live site (docs/VIDEO.md).
//
//   LIVINGGRAPH_BROWSER_EXECUTABLE=/path/to/chrome node scripts/video/capture.mjs [site] [out dir]
//
// Writes PNGs at 2x scale: laptop shots at 1440x900, the phone shot at 390x844. Read-only: nothing is signed.
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(new URL('../../web/package.json', import.meta.url));
const {chromium} = require('playwright-core');
const site = (process.argv[2] ?? 'https://livinggraph.vercel.app').replace(/\/$/, '');
const out = path.resolve(process.argv[3] ?? '.local/video/shots');
await mkdir(out, {recursive: true});
const browser = await chromium.launch({executablePath: process.env.LIVINGGRAPH_BROWSER_EXECUTABLE, headless: true});
const laptop = await browser.newContext({viewport: {width: 1440, height: 900}, deviceScaleFactor: 2, colorScheme: 'dark', reducedMotion: 'reduce'});
const page = await laptop.newPage();

async function open(url) {
  await page.goto(url, {waitUntil: 'networkidle', timeout: 90000});
  await page.waitForTimeout(1200);
}
async function shot(name) {
  await page.screenshot({path: path.join(out, name + '.png')});
  console.log('captured', name);
}
async function scrollTo(text, offset = 140) {
  const target = page.getByText(text, {exact: false}).first();
  await target.waitFor({timeout: 30000});
  const box = await target.boundingBox();
  await page.evaluate(([y, o]) => window.scrollBy(0, y - o), [box.y, offset]);
  await page.waitForTimeout(600);
}

// 7: home with the featured record.
await open(site + '/');
await shot('home');

// 8: run 1, replayed in Gno.
await open(site + '/r/onyx-1/1');
await page.getByRole('button', {name: 'Replay in Gno'}).first().click();
await page.getByText('matches the record').first().waitFor({timeout: 60000});
await page.waitForTimeout(800);
await shot('replay');

// 9: drift on the composed run cited by the report realm.
await open(site + '/cr/onyx-1/1');
await scrollTo('Since this run', 120);
await shot('drift');

// 10: the report realm, rendered by Gnoweb from the chain.
await open('https://onyx.testnets.gno.land/r/g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l/report');
await shot('report');

// 11: the program that calls the Gno operator.
await open(site + '/cr/onyx-1/4');
await scrollTo('The program', 260);
await shot('operator');

// 12: the badge and the offline proof verifier.
await open(site + '/embed/r/onyx-1/1');
await page.locator('a').first().screenshot({path: path.join(out, 'badge.png')});
console.log('captured badge');
const proof = await (await fetch(site + '/api/run-proof?id=1&download=1')).text();
const proofFile = path.join(out, 'livinggraph-run-1-proof.json');
await writeFile(proofFile, proof);
await open(site + '/evidence#verify');
await page.locator('input[type=file]').first().setInputFiles(proofFile);
await page.getByText('reproduces').first().waitFor({timeout: 30000});
await scrollTo('reproduces', 260);
await shot('proof');

// 13: the phone.
const phone = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 3, colorScheme: 'dark', reducedMotion: 'reduce', isMobile: true, hasTouch: true});
const mobile = await phone.newPage();
await mobile.goto(site + '/', {waitUntil: 'networkidle', timeout: 90000});
await mobile.waitForTimeout(1200);
await mobile.screenshot({path: path.join(out, 'phone.png')});
console.log('captured phone');
await browser.close();
