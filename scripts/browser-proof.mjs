import assert from 'node:assert/strict';
import path from 'node:path';
import {chromium} from 'playwright-core';

export async function checkBrowser(explorer, wallet) {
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
    const story = desktop.getByRole('region', {name: 'Interactive execution walkthrough'});
    const storyValues = story.locator('#story-values');
    await storyValues.getByText('36.000', {exact: true}).waitFor();
    await story.getByRole('button', {name: 'Replay history'}).click();
    await story.getByText('Replay matched in Gno', {exact: true}).waitFor();
    await storyValues.getByText('20.000', {exact: true}).waitFor();
    await desktop.getByText('Observations · 12, 18, 30', {exact: true}).waitFor();
    await story.getByRole('button', {name: 'Compare methods', exact: true}).click();
    await storyValues.getByText('36.000', {exact: true}).waitFor();
    await storyValues.getByText('48.000', {exact: true}).waitFor();
    await desktop.getByText('Observations · 24, 36, 48', {exact: true}).waitFor();
    await story.getByRole('link', {name: 'Inspect Earlier input · v1'}).click();
    await desktop.getByRole('complementary', {name: 'Selected contribution'}).getByText('v1 · 12, 18, 30', {exact: true}).waitFor();
    await story.getByRole('link', {name: 'Inspect this run'}).click();
    await desktop.getByRole('complementary', {name: 'Selected contribution'}).getByRole('heading', {name: 'Run 2'}).waitFor();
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
    await desktop.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
    if (outputs) {
      await desktop.screenshot({path: path.join(outputs, 'LivingGraph live atlas.png')});
      await desktop.screenshot({path: path.join(outputs, 'LivingGraph desktop.png'), fullPage: true});
    }

    const mobile = await browser.newPage({viewport: {width: 360, height: 800}, isMobile: true, hasTouch: true});
    mobile.on('pageerror', error => errors.push(error.message));
    await mobile.goto(explorer + '/?object=run:1&chain=gnoland-1');
    await mobile.getByRole('heading', {name: 'Different deployment', exact: true}).waitFor();
    await mobile.goto(explorer + '/?object=run:1&chain=livinggraph-proof');
    await mobile.getByRole('button', {name: 'Switch to dark theme'}).click();
    await mobile.getByRole('heading', {name: 'Run 1', exact: true}).waitFor();
    assert.equal(await mobile.locator('html').getAttribute('data-theme'), 'dark');
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'Mobile layout overflows.');
    await mobile.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
    if (outputs) await mobile.screenshot({path: path.join(outputs, 'LivingGraph mobile.png'), fullPage: true});
    const walletChecks = await checkWallet(browser, explorer, wallet, errors, outputs);
    assert.deepEqual(errors, []);
    return {browser: 'Chromium', version: browser.version(), checks: ['live hero trail', 'historical replay in the hero',
      'same-version hero comparison', 'revision observations', 'open explorer from the trail', 'graph selection', 'version inspector',
      'Gno replay', 'browser replay', 'wrong-chain link guard', 'fork comparison', 'list search', 'mobile deep link', 'dark theme', 'no horizontal overflow', ...walletChecks]};
  } finally {
    await browser.close();
  }
}
async function checkWallet(browser, explorer, wallet, errors, outputs) {
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}, colorScheme: 'light'});
  page.on('pageerror', error => errors.push(error.message));
  const {sign, ...fixture} = wallet;
  let requests = 0;
  await page.exposeFunction('signWithDisposableGnokey', (request, actor) => {
    requests++;
    return sign(request, actor);
  });
  await page.addInitScript(({accounts, chain, rpc}) => {
    window.proofActor = 'noor';
    window.proofChain = 'gnoland-1';
    const success = data => ({code: 0, status: 'success', data});
    window.adena = {
      AddEstablish: async () => success({}),
      GetAccount: async () => success({address: accounts[window.proofActor], chainId: window.proofChain}),
      GetNetwork: async () => success({chainId: window.proofChain, rpcUrl: rpc}),
      DoContract: async request => {
        if (window.proofReject) return {code: 4001, status: 'failure', type: 'TRANSACTION_REJECTED'};
        return success({hash: await window.signWithDisposableGnokey(request, window.proofActor), document: {chain_id: chain}});
      },
    };
  }, fixture);
  await page.goto(explorer + '/#contribute');
  const connect = page.locator('#connect-wallet');
  const form = page.locator('#contribution-form');
  const list = page.locator('#transaction-list');
  await connect.click();
  await page.getByText('Select ' + wallet.chain + ' in Adena, then connect again.', {exact: true}).waitFor();
  assert.equal(await form.getByRole('button', {name: 'Review transaction'}).isDisabled(), true);
  await page.evaluate(chain => { window.proofChain = chain; }, wallet.chain);
  await connect.click();
  await page.waitForFunction(address => document.getElementById('wallet-status').textContent.startsWith(address), wallet.accounts.noor);

  async function review(action, values) {
    await form.locator('#contribution-action').selectOption(action);
    for (const [name, value] of Object.entries(values)) {
      const control = form.locator('[name="' + name + '"]');
      if (name === 'method') await control.selectOption(value);
      else await control.fill(value);
    }
    await form.getByRole('button', {name: 'Review transaction'}).click();
    await page.locator('#review-detail').getByText(wallet.chain, {exact: true}).waitFor();
  }

  async function submit(action, values) {
    await review(action, values);
    const previous = requests;
    const visibleReceipts = await list.locator('li').count();
    await page.getByRole('button', {name: 'Sign in Adena'}).click();
    await page.waitForFunction(count => document.querySelector('#transaction-list').children.length > count, visibleReceipts);
    const latest = list.locator('li').first();
    await latest.getByText(/^Confirmed at block /).waitFor();
    assert.equal(requests, previous + 1);
    return latest;
  }

  const initial = {id: 'wallet-readings', version: '0', series: '12,18,30'};
  await review('publish', initial);
  await page.evaluate(() => { window.proofReject = true; });
  await page.getByRole('button', {name: 'Sign in Adena'}).click();
  await page.getByText('You declined the transaction in Adena.', {exact: true}).waitFor();
  assert.equal(requests, 0);
  await page.evaluate(() => { window.proofReject = false; });
  await review('publish', initial);
  await page.evaluate(() => { window.proofActor = 'sam'; });
  await page.getByRole('button', {name: 'Sign in Adena'}).click();
  await page.getByText('The Adena account changed. Reconnect and review again.', {exact: true}).waitFor();
  assert.equal(requests, 0);

  async function selectAccount(actor) {
    await page.evaluate(actor => { window.proofActor = actor; }, actor);
    await connect.click();
    await page.waitForFunction(address => document.getElementById('wallet-status').textContent.startsWith(address), wallet.accounts[actor]);
  }

  await selectAccount('noor');
  await submit('publish', initial);
  await selectAccount('sam');
  await submit('create', {id: 'wallet-mean', dataset: 'wallet-readings', method: 'mean'});
  await submit('record', {id: 'wallet-mean', version: '0'});
  await selectAccount('noor');
  await submit('publish', {id: 'wallet-readings', version: '1', series: '24,36,48'});
  await submit('fork', {id: 'wallet-peak', parent: 'wallet-mean', method: 'peak'});
  await submit('record', {id: 'wallet-peak', version: '2'});
  await selectAccount('sam');
  const latest = await submit('record', {id: 'wallet-mean', version: '0'});
  const receiptLink = await latest.getByRole('link', {name: /^Transaction /}).getAttribute('href');
  const runLink = latest.getByRole('link', {name: /^Open recorded run /});
  await runLink.click();
  await page.getByRole('complementary', {name: 'Selected contribution'}).getByText('36.000', {exact: true}).waitFor();
  await page.goto(receiptLink);
  await list.locator('li').first().getByText(/^Confirmed at block /).waitFor();

  const lookup = page.locator('#transaction-lookup');
  await lookup.getByRole('textbox', {name: 'Transaction hash'}).fill(wallet.failureHash);
  await lookup.getByRole('button', {name: 'Track hash'}).click();
  await list.locator('li').first().getByText(/^Execution failed at block /).waitFor();
  if (outputs) await page.locator('#contribute').screenshot({path: path.join(outputs, 'LivingGraph signing and receipts.png')});
  return ['wallet provider fixture', 'wrong wallet chain blocked', 'wallet rejection', 'changed wallet account blocked',
    'seven signed demo actions', 'committed receipt polling', 'shareable receipt after reload', 'failed execution shown'];
}
