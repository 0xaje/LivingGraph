# Wallet signing and transaction evidence

Use a recent official Adena extension in a desktop Chromium browser. Open a LivingGraph deployment that is configured for the same Gno chain as Adena. The site never handles a private key or asks for a recovery phrase. Reading never needs a wallet. Adena opens only after you choose **Connect Adena** or **Sign in Adena**.

## Sign an action

1. Choose **Connect Adena** in the header and approve the connection. The network pill and Adena must show the same chain: `onyx-1` for the testnet, `gnoland-1` for mainnet.
2. Open **Contribute** and choose an action: **Publish a dataset**, **Create a method**, **Compose a method**, **Fork a method** or **Record a run**. Links from records, such as "Record a run of …" on a receipt, open the action with its fields filled in.
3. **Prepare.** The fields are checked against the current chain state as you type, and a preview computes the result in the browser before anything is sent.
4. **Review.** The page lists exactly what Adena will sign: the realm, function, arguments, signer and network. It also lists what changes and what does not. On mainnet an extra confirmation is required.
5. **Sign in Adena.** Before the request opens, the site checks the account, network and realm again. Review the fee and storage deposit in Adena. Every LivingGraph action is a single realm call that transfers no tokens. On a public network the call still pays fees and storage deposits.
6. **Receipt.** The page checks the exact hash through Signed, Broadcast, In block and Executed. It then links to the new record. A failed call shows a plain reason mapped from the realm error and a suggested fix.

If you change account or network after Review, the site refuses to sign and asks you to review again.

## Read transaction evidence

Confirmed means the configured RPC returned a committed transaction whose raw bytes hash to the requested ID, with successful execution. Failed means the node found it with an execution error. If the node has not seen the hash or cannot be reached, the receipt stays pending. The site never signs again automatically.

**Receipts** keeps recent hashes in this browser and offers **Look up a transaction** for any hex or base64 hash, including gnokey package uploads. Each receipt has its own shareable page at `/tx/<chain>/<hash>`. Events from the configured LivingGraph realms link to their records. This is an exact-hash lookup through one configured node, not an independent inclusion proof or a search across the whole chain.

## Implementation and verification

The adapter (`web/lib/adena/`) uses Adena's injected `AddEstablish`, `GetAccount`, `GetNetwork` and `DoContract` requests. It pins the approval to the confirmed wallet network and leaves fee estimation to Adena. The allowed functions are fixed per realm: dataset `Publish` and `PublishDocumented`, model `Create`, `Fork` and `Record`, and compute `Publish`, `Fork` and `Record`. References: [Adena inject source](https://github.com/onbloc/adena-wallet/blob/22dadd17d38797c83cb3502a7113da92db0e454d/packages/adena-extension/src/inject.ts) · [request types](https://github.com/onbloc/adena-wallet/blob/22dadd17d38797c83cb3502a7113da92db0e454d/packages/adena-extension/src/inject/types/transactions.ts) · [Gno JSON-RPC](https://docs.gno.land/resources/rpc-endpoints/).

**Verified with the real extension on Onyx (2026-12-14).** A second account forked `rainfall-peak` at block 1,853,001 and recorded run 4 (48.000) at block 1,853,112 through the web app in Chrome. Both receipts confirmed by exact hash, and the Gno replay matched. The local signed proof still covers the original explorer with a provider fixture that forwards to disposable gnokey signers. The mainnet signature waits for mainnet funding. See [evidence](../evidence/README.md).
