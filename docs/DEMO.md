# Demonstration · The number that changed

On February 11, 2026, the U.S. Bureau of Labor Statistics told the country that 2025 had added 403,000 fewer jobs than it first reported. Every brief, slide and article that quoted the first figure became wrong at once, and none of them knew. This demonstration replays that moment on Gno.land, with the official numbers, and shows what it looks like when a result remembers where it came from.

This is the story the [demo film](https://youtu.be/M3wEK-LuiBs) tells in 1:48 ([script](VIDEO.md)).

Every observation comes from the official extract in `examples/data/bls-ces-benchmark-2025.json` (BLS, public domain). Nothing is invented. Three separate accounts sign the story, because ownership is the point: the people who publish data, the people who analyse it and the people who question it should never need each other's permission.

- **The steward** republishes the official tables: `us-payrolls-2025` (monthly payroll changes, thousand jobs) and `us-hourly-earnings-mar-2025` (hourly earnings by industry, USD/hour).
- **The author** writes the methods, records results and keeps a living report realm.
- **The challenger** forks a method and contributes an operator written in Gno.

`scripts/story.mjs` holds the steps and the values they must produce. `scripts/release.ps1 story` signs all 24 transactions on a public network with one key per role, and `scripts/dev-chain.mjs` seeds the same story on a local chain. Any single step can also be signed in the web app's **Contribute** with [Adena](WALLET.md), or in Gnoweb.

## The story

1. **The first print.** The steward publishes 2025 payroll changes and March 2025 hourly earnings exactly as first published, with source and licence on chain.
2. **The author's view.** The author creates `payrolls-mean` and records it on the first print: **48.666** thousand jobs a month, pinned to v1.
3. **A figure worth quoting.** The author publishes `jobs-added-2025` (`sum`, pinned to v1).
4. **A report cites it.** The author deploys a living `report` realm, which cites jobs added in 2025 and records it in its own name: **584.000** thousand jobs.
5. **A challenger's tool.** The challenger deploys `iqr`, an interquartile range operator written in Gno, which any composed method can now call as `x:iqr`.
6. **Wages.** The author publishes and records `earnings-median`: **37.155** USD/hour.
7. **The correction.** The steward publishes the benchmark revision of both datasets. Nothing is overwritten; v2 is appended beside v1, signed by the same owner.
8. **The same method, new data.** The author records `payrolls-mean` again. It resolves v2 and gives **15.083**. The v1 result still replays at 48.666, because it is pinned to what it read.
9. **A different question.** The challenger forks `payrolls-best-month` from the author's method without asking, and records it on v2: **108.000**.
10. **What the revision removed.** The author composes `benchmark-revision` (`sum,@jobs-added-2025,-`) and records it: **−403.000** thousand jobs.
11. **The challenger's operator at work.** The challenger publishes `earnings-spread` with `x:iqr` and records it: **11.170** USD/hour.
12. **Where hiring was heading.** The challenger records `payrolls-trend` on v2: **−2.541** thousand jobs per month.

## What to look at

- **Drift.** Open the record for `jobs-added-2025`. It says it was recorded as 584.000 on v1, and that the same unchanged method gives 181.000 on v2. The method did not change; the data did.
- **The report that notices.** Open the report realm in Gnoweb. It replays its own citation and says the data was corrected after it was cited.
- **Replay in Gno.** On any record, press **Replay in Gno**. The realm recomputes from the pinned inputs and says whether it matches. **Reproduce in browser** recomputes independently.
- **Proof.** Download a run proof and verify it on **Evidence › Verify a proof** or with `node scripts/verify-run-proof.mjs`.
- **Receipts.** Every step has a block, a hash and an event that links back to its record.

The expected values are acceptance criteria: the release script stops if any recorded value, replay or drift differs. The confirmed transactions on Onyx are in the [evidence](../evidence/README.md).
