import {read} from './read.mjs';
import {actions, AdenaWallet, prepareAction} from './wallet.mjs';
import {transactionTracker} from './transactions.mjs';

const find = id => document.getElementById(id);
const connect = find('connect-wallet');
const walletStatus = find('wallet-status');
const form = find('contribution-form');
const controls = find('signing-fields');
const operation = find('contribution-action');
const fields = find('contribution-fields');
const review = find('transaction-review');
const sign = find('sign-transaction');
const cancel = find('cancel-review');
const detail = find('review-detail');
const notice = find('signing-status');
let account;
let prepared;
let config;
let tracker;

function showFields() {
  review.hidden = true;
  prepared = undefined;
  fields.replaceChildren();
  for (const field of actions.get(operation.value).fields) {
    const label = document.createElement('label');
    label.textContent = field.label;
    const input = document.createElement(field.choices ? 'select' : 'input');
    input.name = field.name;
    input.required = true;
    if (field.choices) {
      for (const choice of field.choices) {
        const option = document.createElement('option');
        option.value = choice;
        option.textContent = choice === 'mean' ? 'Arithmetic mean' : 'Highest observation';
        input.append(option);
      }
    } else if (field.kind === 'version') {
      input.inputMode = 'numeric';
      input.value = '0';
      input.maxLength = 15;
    } else {
      input.maxLength = field.kind === 'id' ? 40 : 288;
      input.autocapitalize = 'off';
      input.spellcheck = false;
    }
    label.append(input);
    fields.append(label);
  }
}

async function loadConfig() {
  try {
    config = await read('/api/config');
    tracker = transactionTracker({config, read, refresh: () => document.dispatchEvent(new Event('livinggraph:refresh'))});
    connect.disabled = false;
    find('transaction-lookup').querySelector('button').disabled = false;
    walletStatus.textContent = 'Signing network · ' + config.chain;
  } catch (error) {
    walletStatus.textContent = error.message;
  }
}

for (const [id, action] of actions) {
  const option = document.createElement('option');
  option.value = id;
  option.textContent = action.label;
  operation.append(option);
}
showFields();
loadConfig();

function resetReview() {
  prepared = undefined;
  review.hidden = true;
}

operation.addEventListener('change', showFields);
form.addEventListener('input', resetReview);
cancel.addEventListener('click', () => { resetReview(); operation.focus(); });

connect.addEventListener('click', async () => {
  connect.disabled = true;
  controls.disabled = true;
  account = undefined;
  resetReview();
  notice.textContent = '';
  walletStatus.textContent = 'Connecting to Adena…';
  try {
    account = await new AdenaWallet(window.adena).connect(config.chain);
    controls.disabled = false;
    walletStatus.textContent = account.address + ' · ' + account.chainId;
    connect.textContent = 'Reconnect Adena';
  } catch (error) {
    walletStatus.textContent = error.message;
  } finally {
    connect.disabled = false;
  }
});

form.addEventListener('submit', event => {
  event.preventDefault();
  notice.textContent = '';
  try {
    if (!account) throw new Error('Connect Adena to review a transaction.');
    prepared = prepareAction(operation.value, new FormData(form), config, account);
    detail.replaceChildren();
    const action = actions.get(prepared.actionID);
    const lines = [['Chain', prepared.chain], ['Signer', prepared.caller], ['Realm', prepared.realm],
      ['Function', prepared.func], ...action.fields.map((field, index) => [field.label, prepared.args[index]])];
    for (const [label, value] of lines) {
      const term = document.createElement('dt');
      const definition = document.createElement('dd');
      term.textContent = label;
      definition.textContent = value;
      detail.append(term, definition);
    }
    review.hidden = false;
    sign.focus();
  } catch (error) {
    resetReview();
    notice.textContent = error.message;
  }
});

sign.addEventListener('click', async () => {
  const draft = prepared;
  if (!draft) return;
  sign.disabled = true;
  cancel.disabled = true;
  connect.disabled = true;
  controls.disabled = true;
  notice.textContent = 'Checking that both Gno realms are ready…';
  try {
    const deployment = await read('/api/signing');
    notice.textContent = 'Approve the transaction in Adena.';
    const hash = await new AdenaWallet(window.adena).sign(draft, deployment);
    tracker.track(hash, draft.label, true);
    resetReview();
    notice.textContent = 'Adena submitted the transaction. Follow its status below.';
    document.getElementById('transactions-heading').focus();
  } catch (error) {
    resetReview();
    notice.textContent = error.message;
    connect.focus();
  } finally {
    sign.disabled = false;
    cancel.disabled = false;
    connect.disabled = false;
    controls.disabled = false;
  }
});
