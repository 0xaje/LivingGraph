# Demonstration · A revised dataset

The story needs at least two funded accounts on the same chain. For the clearest ownership story use three: Noor owns the data, Sam writes the method, and Paz challenges it. A single deployer can stand in for Noor and Sam, as it did on Onyx. Every step can be signed in the web app's **Contribute** with [Adena](WALLET.md): switch accounts in Adena and reconnect whenever the author changes. Gnoweb Actions and gnokey support the same calls. `scripts/release.ps1 demo` sends steps 1 to 5 and 7 from one gnokey key. On a public chain, follow the [mainnet runbook](MAINNET.md).

1. **Noor publishes the source.** Publish a dataset: `rainfall`, expected version 0, values `12,18,30`, unit `mm`, with a source and licence (`PublishDocumented`).
2. **Sam publishes the method.** Create a method: `rainfall-mean` over `rainfall`, algorithm mean.
3. **Sam records the baseline.** Record a run of `rainfall-mean` on the latest revision. The result is **20.000**, pinned to v1.
4. **Noor publishes a correction.** Publish `rainfall` again with expected version 1 and values `24,36,48`. Record `rainfall-mean` again: it resolves v2 and gives **36.000**.
5. **Revisit the baseline.** Open run 1 and choose **Replay in Gno**. The realm replays across the dataset boundary against v1. **Reproduce in browser** recomputes independently from the pinned observations. Both give 20.000.
6. **Paz challenges the aggregation.** Fork a method: `rainfall-peak` from `rainfall-mean`, algorithm peak. Record a run of it on v2: **48.000**. Compare runs 2 and 4. The verdict is "Same revision (v2), different method: +12.000 from the method alone." The Atlas draws the fork as a dashed amber edge.
7. **Compose.** Compose a method: `initial-mean` pinned to v1 with the program `mean`. Then `change-in-mean` pinned to v2 with the program `mean,@initial-mean,-`. Record it: **16.000**.
8. **Inspect provenance.** Every receipt shows the block, the hash and the event, with a link to its record. **Receipts › Look up a transaction** accepts any hash, including package uploads. Download a run proof and verify it on **Developers › Verify a proof** or with `node scripts/verify-run-proof.mjs`.

The expected numbers are acceptance criteria. Actual receipts are in the [evidence](../evidence/README.md). On Onyx, every step above was confirmed on 2026-12-14. Step 6 was signed with the real Adena extension.
