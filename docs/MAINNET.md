# Mainnet release runbook

Mainnet is the Gnome Tavern judging target. Continue to run disposable proofs on a local chain, then repeat the demonstration on gnoland-1 after the owner confirms the deployer, funds and signing approval. The [organizer's December 11 update](https://teapawt.org/_gnoland/article/2131425976332730521) states that builders using the screening allocation should use the same key that deployed on testnet. The final funding cutoff is December 16 at 02:00 WAT and submissions close December 18 at 02:00 WAT.

## Before signing

1. Confirm the local deployer key corresponds to the owner-authorized public address and namespace. An address-based namespace avoids separate registration. Prepare a distinct second contributor for the ownership test. Check each public balance with `gnokey query bank/balances/<address> -remote https://rpc.gno.land:443` and budget spendable GNOT for gas and storage across three package uploads and ten demonstration calls. Check the current gas price with `gnokey query auth/gasprice -remote https://rpc.gno.land:443`. Mainnet has no faucet. [Gno.land setup](https://docs.gno.land/builders/getting-started/) · [Gas fees](https://docs.gno.land/resources/gas-fees/) · [Storage deposits](https://docs.gno.land/resources/storage-deposit/)
2. Run `node scripts/mainnet-preflight.mjs <namespace>` to verify the chain ID and inspect source availability and callable read APIs. This read-only check does not establish namespace ownership, address balance, GPAS clearance or name availability. A failed or unavailable read is a reason to investigate package status. [Gno.land network table](https://docs.gno.land/resources/gnoland-networks/)
3. Stage only production sources using `node scripts/stage-realms.mjs <namespace> <new-directory>`. Inspect the printed paths and note the exact source commit. Package replacements are not deployable.
4. Use the approved local wallet and the official `gnokey maketx addpkg` workflow with chain ID `gnoland-1` and the explicit published mainnet RPC. Estimate gas and storage deposit with `-simulate only` before each authorized broadcast. Use separate signed deployments, starting with dataset. Preserve the package path, confirmed height, receipt and hash before moving to the second realm. Do not use local rehearsal fees on mainnet.
5. Confirm the dataset is active and callable before deploying the model and compute realms, which both import it. Simulate and approve each upload separately. Check source visibility and activation separately. A receipt for package submission is insufficient if the package is parked. For the exact target rules, refer to [Gno.land networks](https://docs.gno.land/resources/gnoland-networks/) and [Gno package configuration](https://docs.gno.land/resources/configuring-gno-projects/).

## Windows release helper

`scripts/release.ps1` runs the signing steps above with gnokey from Windows PowerShell. It reads the gas price from the chain, simulates every transaction and sizes the gas limit, fee and storage deposit from that simulation, then asks for `YES` before it broadcasts. The password is typed once and goes to gnokey on stdin.

1. `& .\scripts\release.ps1 check -Network mainnet`. This is read-only. It shows the gas price, the deployer balance and whether each realm is deployed.
2. `node scripts/stage-realms.mjs <address> .local/stage-mainnet`. Then compare the staged files with the sources verified on Onyx.
3. `& .\scripts\release.ps1 upload -Network mainnet -Realm dataset`. Then upload `model`, then `compute`. Record each HEIGHT and TX HASH.
4. Set `LIVINGGRAPH_INDEX_START_HEIGHT` to the dataset upload height in the read service environment. Then run `node scripts/mainnet-preflight.mjs <address> --staged .local/stage-mainnet --require-active`.
5. `& .\scripts\release.ps1 demo -Network mainnet` publishes the deployer's 11 demonstration calls. The second account signs the fork and its run in the web app with Adena.

`-Network onyx` targets the testnet. `-Network dev` with `-KeyHome` targets the local chain from `scripts/dev-chain.mjs`. The signing path was exercised there before mainnet funding.

## Mainnet verification

- Run `node scripts/mainnet-preflight.mjs <namespace> --staged <new-directory> --require-active` after all deployments. This exits unsuccessfully unless the read APIs answer and each byte-for-byte Gno source file matches what was staged. Save the JSON output alongside the confirmed package receipts. Confirm the three native Gnoweb pages render at their exact package paths.
- Configure the read service with `LIVINGGRAPH_CHAIN_ID=gnoland-1`, the explicit mainnet RPC, all three deployed realm paths and `LIVINGGRAPH_GNOWEB_URL=https://gno.land`. Set up the persistent index from the confirmed Dataset upload block, run hosting preflight against the same staged source, and check readiness, index catch-up and replay. A local browser origin suffices for rehearsal. Page publication or a DoraHacks submission is a separate owner decision. [Hosted backend runbook](HOSTING.md)
- Use the two authorized, funded Adena accounts to approve seven calls in order: dataset v1, baseline model, baseline run v1, dataset v2, latest mean run, peak fork, and peak run pinned to v2. Switch and reconnect Adena when changing authors. Verify historical v1 replay at `20.000`, mean v2 at `36.000`, and the v2 fork at `48.000`. See [wallet signing](WALLET.md) and [the exact arguments](DEMO.md).
- Use Gnoweb Actions or gnokey to approve the three compute calls from the [backend operator guide](BACKEND.md). Verify the composed result at `16.000`, find it through discovery, and verify the downloaded run proof offline.
- Use **Track hash** to look up the package upload receipts from gnokey. Confirm the hash and block for each demo action. Follow the recorded-run link from its execution event.
- Add receipts to the deployment manifest and confirm the documented transaction links. The [demo](DEMO.md) supplies the expected storyline and results.
