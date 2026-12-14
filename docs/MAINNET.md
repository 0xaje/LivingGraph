# Mainnet release runbook

Mainnet is the Gnome Tavern judging target. Continue to run disposable proofs on a local chain, then repeat the demonstration on gnoland-1 after the owner confirms the deployer, funds and signing approval. The [organizer's December 11 update](https://teapawt.org/_gnoland/article/2131425976332730521) states that builders using the screening allocation should use the same key that deployed on testnet. The final funding cutoff is December 16 at 02:00 WAT and submissions close December 18 at 02:00 WAT.

## Before signing

1. Verify the owner controls the funded deployer and the chosen namespace. An address-based namespace avoids separate registration. Verify spendable GNOT and the required deployment storage deposit. Mainnet has no faucet.
2. Run `node scripts/mainnet-preflight.mjs <namespace>` to verify the target chain and whether source is readable at the expected paths. This read-only check does not establish namespace ownership, address balance, GPAS clearance or name availability. Review the public [Gno.land network table](https://docs.gno.land/resources/gnoland-networks/) and [setup instructions](https://docs.gno.land/builders/getting-started/).
3. Stage only production sources using `node scripts/stage-realms.mjs <namespace> <new-directory>`. Inspect the printed paths and note the exact source commit. Package replacements are not deployable.
4. Use the approved local wallet and the official `gnokey maketx addpkg` workflow with chain ID `gnoland-1` and the explicit published mainnet RPC. Estimate gas and storage deposit with `-simulate only` before each signed broadcast. Use separate signed deployments, starting with dataset. Preserve the package path, confirmed height, receipt and hash before moving to the second realm.
5. Confirm the dataset is active and callable before deploying the model import. Check source visibility and activation separately. A receipt for package submission is insufficient if the package is parked. For the exact target rules, refer to [Gno.land networks](https://docs.gno.land/resources/gnoland-networks/) and [Gno package configuration](https://docs.gno.land/resources/configuring-gno-projects/).

## Mainnet verification

- Confirm both native Gnoweb pages render at their exact package paths.
- Configure the explorer with `LIVINGGRAPH_CHAIN_ID=gnoland-1`, the explicit mainnet RPC, both deployed realm paths and `LIVINGGRAPH_GNOWEB_URL=https://gno.land`. Check graph reads, links and Gno replay. A local browser origin suffices for rehearsal. Page publication or a DoraHacks submission is a separate owner decision.
- Prepare two distinct authorized Adena accounts with enough spendable GNOT for their approved calls and storage. Use **Contribute** to publish dataset v1, create the baseline model, record a v1 execution, append v2, and record the latest and a same-version fork. Switch and reconnect Adena when changing authors. Verify the historical replay and same-version comparison. See [wallet signing](WALLET.md).
- Use **Track hash** to look up the package upload receipts from gnokey. Confirm the hash and block for each demo action. Follow the recorded-run link from its execution event.
- Add receipts to the deployment manifest and confirm the documented transaction links. The [demo](DEMO.md) supplies the expected storyline and results.
