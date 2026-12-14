# Wallet signing and transaction evidence

Use a recent official Adena extension for desktop Chromium. Open the LivingGraph deployment configured for the exact Gno chain and realm paths. The **Contribute** panel requests permission for the current site and checks that the selected account and network match. The page never handles the wallet's private key or asks for a seed phrase.

## Sign an action

1. Choose **Connect Adena** and approve the connection. For the mainnet demo, Adena and the explorer must both be on gnoland-1.
2. Choose a dataset publication, model creation, fork, or run recording action. See [the demo script](DEMO.md) for the sequence and inputs.
3. Choose **Review transaction**. Check the chain, contribution arguments, wallet address and realm path. The site rechecks the account, network and realm availability before opening the signing request.
4. Choose **Sign in Adena**. Review the account, payload and estimated fees in the wallet. LivingGraph requests one zero-transfer realm call. On a public network, token usage can still include fees and storage deposits.

If you change account or chain, reconnect before signing. The check refuses an altered account after review. To deploy the packages themselves, follow [the mainnet runbook](MAINNET.md) and use gnokey from an authorized account. You can paste those package transaction hashes in the same tracker.

## Read transaction evidence

A wallet hash starts bounded confirmation polling. Confirmed means the configured Gno RPC located the matching raw transaction in a committed block and reported successful execution. Failed means the node located the transaction and reported an execution error. If the node has not seen a hash or becomes unavailable, the page keeps the hash available for a later check and does not sign again automatically.

The tracker accepts Gno hashes as base64 or hex, shows the chain, block and a shareable receipt link, and keeps recent hashes in this browser. Confirmed LivingGraph execution events link to their recorded run for replay. Links include the requested chain and receipts with events outside the configured realms omit those unrelated events. This is exact-hash lookup through a configured RPC, not an independent inclusion proof or a chain-wide search.

## Implementation and verification

The browser adapter follows Adena's injected `AddEstablish`, `GetAccount`, `GetNetwork` and top-level `DoContract` request. It uses the confirmed wallet network to pin the approval and leaves fee estimation to Adena. Protocol references are [upstream extension source](https://github.com/onbloc/adena-wallet/blob/22dadd17d38797c83cb3502a7113da92db0e454d/packages/adena-extension/src/inject.ts), [extension request types](https://github.com/onbloc/adena-wallet/blob/22dadd17d38797c83cb3502a7113da92db0e454d/packages/adena-extension/src/inject/types/transactions.ts) and [Gno JSON-RPC](https://docs.gno.land/resources/rpc-endpoints/).

The local signed demo exercises the request with a browser provider fixture that forwards each approval to disposable gnokey signers. Transaction receipts are read back from the real local chain. That verification covers the application payload, review and network guards, browser outcomes, and node tracking. The real extension popup and mainnet execution still require the funded release rehearsal.
