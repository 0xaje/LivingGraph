# Gnome Tavern submission (DoraHacks)

Paste-ready text for the BUIDL form at https://dorahacks.io/hackathon/gnome-tavern. Every claim below is checkable through the links in the Details section.

The repository is public and the demo video is on YouTube. The deployer named here is the version 2 steward account, so screening GNOT goes to a key we still hold.

## Form fields

**BUIDL name**

```
LivingGraph
```

**Logo:** `.local/submission/livinggraph-logo.png` (512×512, mark on dark).

**Cover image, if asked:** `.local/submission/livinggraph-cover.png` (1920×1080, from the film).

**One-line vision**

```
Every number keeps a receipt: the exact data revision and method behind it, recorded on Gno.land, replayed by the chain, and told when the data is later corrected.
```

**Category:** dApp. **Tags:** Smart Contracts, dApps, Go, Layer 1, Blockchain.

**GitHub:** https://github.com/0xaje/LivingGraph

**Website:** https://livinggraph.vercel.app

**Demo video:** https://youtu.be/M3wEK-LuiBs

**Social link (X), if asked:** https://x.com/0xaje_/status/2132525586031497326

**Testnet deployment link:**

```
https://onyx.testnets.gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/compute
```

## Details (paste as Markdown)

```markdown
**Testnet deployment link:** https://onyx.testnets.gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/compute
**Testnet deployer:** g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e (onyx-1)

**Try it (no wallet needed):** https://livinggraph.vercel.app
**Demo video (1:48):** https://youtu.be/M3wEK-LuiBs
**Code:** https://github.com/0xaje/LivingGraph

## The problem

On February 11, 2026 the U.S. Bureau of Labor Statistics published its annual benchmark revision. Payroll growth for 2025, first published as 584,000 jobs, became 181,000. Every brief, slide and dashboard that quoted the first number was now wrong, and nothing told them. Spreadsheets overwrite. Notebooks drift. Citations go stale.

## What LivingGraph does

LivingGraph is an executable knowledge atlas. Every result is a record tied to the exact dataset revision and the exact method that produced it, kept on Gno.land.

- **Replay in Gno.** The realm recomputes any result from the revision it pinned and says whether it matches. The chain does the arithmetic, not our servers.
- **Drift.** A record whose data was corrected later shows what the same, unchanged method gives on the latest revision: "Recorded 584.000 on v1. On the latest revision, v2, jobs-added-2025 gives 181.000 (−403.000). The method did not change; the data did."
- **Composition.** Other realms build on records. A report realm cites a result and notices the correction by itself when Gnoweb renders it. A challenger registers `iqr`, an operator written in Gno, that becomes part of the method language.
- **Proof you can check offline.** Download a proof file and verify it in the browser with Web Crypto, or recompute the same arithmetic locally. Nothing is uploaded.
- **Reading needs no wallet.** Anyone can explore every record and replay without connecting anything.
- **Anyone can contribute.** Publish a dataset, write a method, fork one or record a run in five steps: Choose, Prepare, Review, Sign, Receipt. Review shows exactly what Adena will sign, and the receipt follows the transaction to the block by its hash. Contributions signed through the real Adena extension are recorded on Onyx.

## Live on Onyx (onyx-1)

Official BLS data, three separate accounts, five realms, 24 confirmed transactions (blocks 1,857,227 to 1,857,572):

- Data steward: `gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/dataset`, `/model`, `/compute`
- Method author: `gno.land/r/g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l/report` (a living report)
- Challenger: `gno.land/r/g1pg7xltgmunfhyk9vlur4jzmr6yjw80rt3erys5/iqr` (an operator written in Gno)

Every recorded result matches the official figures and every replay returns a match. Hashes and heights: https://github.com/0xaje/LivingGraph/blob/main/evidence/deployment.json

## Judge in five minutes

1. Open https://livinggraph.vercel.app. No wallet needed.
2. Open the featured record and press **Replay in Gno**.
3. Press **Reproduce in browser**, then **Download proof**, and drop it into https://livinggraph.vercel.app/evidence#verify
4. Read **Since this run** on https://livinggraph.vercel.app/cr/onyx-1/1 for the drift line.
5. See the report realm rendered by the chain: https://onyx.testnets.gno.land/r/g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l/report
6. See the Gno operator in a program: https://livinggraph.vercel.app/cr/onyx-1/4 and the registry at https://livinggraph.vercel.app/developers#operators

## Why a chain

- **Revisions cannot be rewritten.** A correction appends a revision signed by the dataset's owner. The first print stays readable at the same address.
- **The replay does not depend on us.** Gnoweb and gnokey reach the same records without our website or read service.
- **Other programs can build on a record**, with authority taken from the immediate caller.
- **Authorship is a signature.** Who published, who computed and who challenged are accounts, not form fields.

What it does not claim: the chain cannot prove that the observations were measured well, or that a statistic is the right one.

## Engineering

- Five Gno realms with unit tests and filetests for the refusals that cross a realm boundary: immutable versions, bounded inputs, paging and traversal, three-decimal fixed-point arithmetic, units checked by the realm.
- A read service that indexes realm events from the chain, with an OpenAPI description.
- A Next.js frontend, keyboard and touch usable, in light and dark themes, checked against WCAG 2.2 AA at three widths.
- Every deployment and verification is recorded with commands, tool versions and outcomes in the evidence directory.

Built with Gno v1.8.1 realms, the Adena wallet, a Node.js read service and a Next.js frontend.

## What's next

- Mainnet deployment of the same story on gnoland-1.
- Stale-result alerts: follow a dataset or method and see when an upstream revision makes your result outdated, then rerun it in one action while the old one stays pinned.
- More data shapes and operations (timestamped series, tables, percentiles, regression), each with Gno tests, a browser port and offline verification.
- A published SDK and a Gno realm template, so anyone can add a method realm without changes to LivingGraph.

Full roadmap: https://github.com/0xaje/LivingGraph/blob/main/docs/ROADMAP.md

Data: U.S. Bureau of Labor Statistics, public domain. LivingGraph is not affiliated with or endorsed by the BLS or by Gno.land.
```

## After mainnet

Add these two lines at the very top of Details, as the organizers ask, and save before December 18, 02:00 WAT:

```
Mainnet deployment link: https://gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/compute
Mainnet realm or package path: gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/compute
```

Update the paths if the mainnet deployment uses different ones.
