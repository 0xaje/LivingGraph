import assert from 'node:assert/strict';
import path from 'node:path';
import {chromium} from 'playwright-core';

export async function checkBrowser(explorer) {
  const browser = await chromium.launch({
    executablePath: process.env.LIVINGGRAPH_BROWSER_EXECUTABLE,
    headless: true,
  });
  const errors = [];
  const outputs = process.env.LIVINGGRAPH_SCREENSHOT_DIR;
  try {
    const desktop = await browser.newPage({viewport: {width: 1440, height: 1000}, colorScheme: 'light'});
    desktop.on('pageerror', error => errors.push(error.message));
    await desktop.goto(explorer);
    await desktop.getByRole('button', {name: 'Run 1', exact: true}).click();
    const inspector = desktop.getByRole('complementary', {name: 'Selected contribution'});
    await inspector.getByRole('button', {name: 'Replay in Gno'}).click();
    await inspector.getByText('20.000 · Gno matched recorded run', {exact: true}).waitFor();
    await inspector.getByRole('button', {name: 'Reproduce in browser'}).click();
    await inspector.getByText('20.000 · Matches recorded run', {exact: true}).waitFor();
    await inspector.getByRole('button', {name: 'rainfall', exact: true}).click();
    await inspector.getByRole('spinbutton', {name: 'Dataset version'}).fill('1');
    await inspector.getByRole('button', {name: 'Read revision'}).click();
    await inspector.getByText('v1 · 12, 18, 30', {exact: true}).waitFor();
    await desktop.getByRole('button', {name: 'Run 2', exact: true}).click();
    await inspector.getByRole('combobox', {name: 'Compare methods on v2'}).selectOption('3');
    await inspector.getByText('12.000', {exact: true}).waitFor();
    await desktop.getByRole('button', {name: 'List', exact: true}).click();
    const search = desktop.getByRole('searchbox', {name: 'Find knowledge'});
    await search.fill('rainfall-peak');
    assert.deepEqual(await desktop.locator('#list button').allTextContents(), ['rainfall-peak', 'Run 3']);
    await search.fill('');
    await desktop.getByRole('button', {name: 'Graph', exact: true}).click();
    await desktop.evaluate(() => scrollTo(0, 0));
    if (outputs) await desktop.screenshot({path: path.join(outputs, 'LivingGraph desktop.png'), fullPage: true});

    const mobile = await browser.newPage({viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true});
    mobile.on('pageerror', error => errors.push(error.message));
    await mobile.goto(explorer + '/?object=run:1&chain=gnoland-1');
    await mobile.getByRole('heading', {name: 'Different deployment', exact: true}).waitFor();
    await mobile.goto(explorer + '/?object=run:1&chain=livinggraph-proof');
    await mobile.getByRole('button', {name: 'Switch to dark theme'}).click();
    await mobile.getByRole('heading', {name: 'Run 1', exact: true}).waitFor();
    assert.equal(await mobile.locator('html').getAttribute('data-theme'), 'dark');
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'Mobile layout overflows.');
    await mobile.evaluate(() => scrollTo(0, 0));
    if (outputs) await mobile.screenshot({path: path.join(outputs, 'LivingGraph mobile.png'), fullPage: true});
    assert.deepEqual(errors, []);
    return {browser: 'Chromium', version: browser.version(), checks: ['graph selection', 'version inspector',
      'Gno replay', 'browser replay', 'wrong-chain link guard', 'fork comparison', 'list search', 'mobile deep link', 'dark theme', 'no horizontal overflow']};
  } finally {
    await browser.close();
  }
}
