# Mainnet release runbook

The story that runs on Onyx today goes to `gnoland-1` next: the same five realms, the same official BLS data, the same 24 transactions and the same expected values. The [organizer's December 11 update](https://x.com/_gnoland/status/2131425976332730521) requires a mainnet deployment for judging and asks builders who use the screening allocation to deploy with the same key that deployed on testnet. For LivingGraph that is the data steward `g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e`. Funding screening closes December 16 at 02:00 WAT and submissions close December 18 at 02:00 WAT. Nothing is signed or spent without the owner's approval.

## Before signing

1. **Accounts.** Use the three Onyx signers in `evidence/deployment.json`. The steward owns `dataset`, `model` and `compute`. The author owns `report` and the challenger owns `iqr`. The December 16 mainnet preflight read 50 GNOT in each account.
2. **Balances and gas.** Read the gas price with `gnokey query auth/gasprice -remote https://rpc.gno.land:443` and the storage rate with `gnokey query params/vm:p:storage_price -remote https://rpc.gno.land:443`. Estimate the story with `release.ps1 story -Network dev` on a disposable chain with three temporary signers and address-based namespaces. Keep the per-step gas and storage output. Price measured gas using the release script's margins and storage using the current per-byte rate. Package-upload simulations on Gno require a signature. With the inert policy, the package deposit is charged at activation, so a submit simulation can omit that deposit. [Gas fees](https://docs.gno.land/resources/gas-fees/) · [Storage deposits](https://docs.gno.land/resources/storage-deposit/)
3. **Package approval.** `gnoland-1` uses the inert code submission policy, like Onyx: a new package is parked until an approver enables it. Check a path with `gnokey query vm/qpkgmeta_json -data <path> -remote https://rpc.gno.land:443`. On Onyx each realm went live within minutes with a 10 GNOT deposit ceiling; the release script waits for status `live` before the next step.
4. **Read-only check.** Run the command below with `check`. It confirms the chain, compares the three named keys against the submitted Onyx addresses, stages the package sources and shows the plan digest, live balances and all five package statuses. `node scripts/mainnet-preflight.mjs <namespace>` separately checks the core realm read APIs.

## Release

`scripts/release.ps1` uses gnokey from PowerShell. Substitute `story` for `check` only when starting the authorized release. Each mainnet step asks for `SIMULATE` before signing the dry run. It then shows the gas fee and storage ceiling and asks for `YES` before signing and broadcasting the priced transaction. A masked password is requested once per signer and passed to gnokey on stdin.

```powershell
& .\scripts\release.ps1 check -Network mainnet -Address g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e -Key livinggraph-steward -Author livinggraph-author -Challenger livinggraph-challenger -KeyHome <gnokey home> -Gnokey <v1.9.0 gnokey executable>
```

The release plans five uploads and 19 calls. The script writes `.local/story-mainnet.json` before broadcasting each step and saves the confirmed height and hash before waiting for GPAS. After a confirmed upload that is still pending approval, run the same command once the package is live. The journal selects the next unconfirmed step and rejects a changed plan or mismatched `-From`. If an interrupted broadcast leaves a pending step in the journal, reconcile it with the chain before attempting another send. Keep the journal and its previous snapshot through the release.

## Verify on mainnet

- All five realms report `live`. Use `node scripts/mainnet-preflight.mjs <namespace> --staged <core stage directory> --require-active` to verify the three core realm files byte for byte. Check `report.gno` and `iqr.gno` against their staged files via `vm/qfile` and verify their behavior with the story.
- Point the read service at `LIVINGGRAPH_CHAIN_ID=gnoland-1`, `https://rpc.gno.land:443`, the dataset, model and compute paths, `LIVINGGRAPH_GNOWEB_URL=https://gno.land` and the dataset upload height as the index start. [Hosting](HOSTING.md)
- The recorded values must match the extract, as they did on Onyx: payroll mean 48.666 (v1) and 15.083 (v2), best month 108.000, jobs added 584.000 with drift to 181.000, benchmark revision −403.000, median earnings 37.155, wage spread by `x:iqr` 11.170, hiring trend −2.541. Every Gno replay matches, and the report realm notices the correction.
- Download each proof and verify it offline. Check every receipt by exact hash under **Receipts › Look up a transaction**.
- Record heights and hashes in `evidence/deployment.json` and the outcome in `evidence/README.md`, then add the mainnet links to the submission.
