# Mainnet release runbook

The story that runs on Onyx today goes to `gnoland-1` next: the same five realms, the same official BLS data, the same 24 transactions and the same expected values. The [organizer's December 11 update](https://x.com/_gnoland/status/2131425976332730521) requires a mainnet deployment for judging and asks builders who use the screening allocation to deploy with the same key that deployed on testnet. For LivingGraph that is the data steward `g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e`. Funding screening closes December 16 at 02:00 WAT and submissions close December 18 at 02:00 WAT. Nothing is signed or spent without the owner's approval.

## Before signing

1. **Accounts.** The steward deploys the dataset, model and compute realms. The method author and the challenger use fresh mainnet keys and deploy their own `report` and `iqr` realms, so each role is a separate owner. Mainnet has no faucet; the steward funds the other two.
2. **Balances and gas.** Check each balance with `gnokey query bank/balances/<address> -remote https://rpc.gno.land:443` and the gas price with `gnokey query auth/gasprice -remote https://rpc.gno.land:443`. On the local rehearsal an upload cost about 1.5 GNOT, almost all storage deposit, and a call 0.10 to 0.27 GNOT. [Gas fees](https://docs.gno.land/resources/gas-fees/) · [Storage deposits](https://docs.gno.land/resources/storage-deposit/)
3. **Package approval.** `gnoland-1` uses the inert code submission policy, like Onyx: a new package is parked until an approver enables it. Check a path with `gnokey query vm/qpkgmeta_json -data <path> -remote https://rpc.gno.land:443`. On Onyx each realm went live within minutes with a 10 GNOT deposit ceiling; the release script waits for status `live` before the next step.
4. **Read-only check.** `& .\scripts\release.ps1 check -Network mainnet -Address g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e` shows the chain, gas price, balance and whether each realm is deployed. `node scripts/mainnet-preflight.mjs <namespace>` verifies the chain ID and the read APIs.

## Release

`scripts/release.ps1` signs with gnokey from Windows PowerShell. It stages the realms, simulates every transaction, sizes the gas and fee from that simulation, shows the cost and asks for `YES` before each broadcast. The password is typed once and goes to gnokey on stdin.

```powershell
& .\scripts\release.ps1 story -Network mainnet -Address g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e -Key <steward key> -Author <author key> -Challenger <challenger key>
```

The script deploys the core realms under the steward's namespace and the contributor realms under their owners' namespaces, then signs the 21 story steps of `scripts/story.mjs`, each from the account it belongs to. If a step fails, fix the cause and resume with `-From <step>`, so confirmed steps are not sent again. The same command ran the story on Onyx, and `-Network dev` rehearses it on the local chain.

## Verify on mainnet

- Every realm reports `live`, and `node scripts/mainnet-preflight.mjs <namespace> --staged <stage directory> --require-active` confirms each deployed Gno file matches the staged source byte for byte.
- Point the read service at `LIVINGGRAPH_CHAIN_ID=gnoland-1`, `https://rpc.gno.land:443`, the dataset, model and compute paths, `LIVINGGRAPH_GNOWEB_URL=https://gno.land` and the dataset upload height as the index start. [Hosting](HOSTING.md)
- The recorded values must match the extract, as they did on Onyx: payroll mean 48.666 (v1) and 15.083 (v2), best month 108.000, jobs added 584.000 with drift to 181.000, benchmark revision −403.000, median earnings 37.155, wage spread by `x:iqr` 11.170, hiring trend −2.541. Every Gno replay matches, and the report realm notices the correction.
- Download each proof and verify it offline. Check every receipt by exact hash under **Receipts › Look up a transaction**.
- Record heights and hashes in `evidence/deployment.json` and the outcome in `evidence/README.md`, then add the mainnet links to the submission.
