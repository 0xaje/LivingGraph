# Demonstration · A revised dataset

Use two independent, funded accounts on the configured chain. For a local rehearsal, prepare two dev accounts before gnodev starts so it can fund them. On a public chain, follow the [deployment runbook](MAINNET.md). The **Contribute** panel supports all writes in this sequence with [Adena](WALLET.md). Switch accounts in Adena and reconnect at each authorship change. Gnoweb actions and gnokey also support the sequence.

1. **Noor publishes the source.** Call dataset Publish with ID rainfall, expected version 0, and 12,18,30.
2. **Sam publishes the method.** Call model Create with ID rainfall-mean, source rainfall and algorithm mean.
3. **Sam records the baseline.** Call model Record with ID rainfall-mean and version 0. Expected value is 20.000, pinned to v1.
4. **Noor publishes a correction.** Call dataset Publish with rainfall, expected version 1, and 24,36,48. Another model Record using version 0 resolves v2 and yields 36.000.
5. **Revisit the baseline.** Open the first run and choose Replay in Gno. The realm replays across the dataset boundary against v1. Choose Reproduce in browser to recalculate independently from the pinned observations. Both should return 20.000.
6. **Noor challenges the aggregation.** Call model Fork with ID rainfall-peak, parent rainfall-mean and algorithm peak. Record rainfall-peak using version 2. Expected value is 48.000. Compare the two v2 runs in the explorer.
7. **Inspect provenance.** The **Transactions** panel shows the committed block and a receipt link. Open a recorded run from its execution event to see the author and pinned input. Paste a gnokey transaction hash into **Track hash** to include package upload or native-action receipts.

Expected numbers in this runbook are acceptance criteria. Use the evidence directory for actual measurements and transaction receipts. Show qualification claims only after each needed network action has confirmed.
