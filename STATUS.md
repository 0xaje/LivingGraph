# LivingGraph status

Updated 2026-12-16. Every claim below links to the evidence behind it. [Evidence](evidence/README.md)

## Where we stand

A real number, corrected by its own publisher, now lives on a public chain with its whole history intact. In February 2026 the U.S. Bureau of Labor Statistics revised 2025 payroll growth from 584,000 jobs to 181,000. On LivingGraph both figures are kept, each tied to the revision it came from, and the chain itself says which one a result was built on. The product works end to end, in public, today.

## Verified

- **Live on the Onyx testnet.** Five realms are deployed and live on `onyx-1`, published by three separate accounts. The data steward `g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e` owns the dataset, model and compute realms. The method author `g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l` owns the living `report` realm. The challenger `g1pg7xltgmunfhyk9vlur4jzmr6yjw80rt3erys5` owns the `iqr` operator realm. All five passed Gno.land's package approval (GPAS) and report `live`. The story is 24 confirmed transactions between blocks 1,857,227 and 1,857,572. [Deployment manifest](evidence/deployment.json)
- **Every result checks out.** Each value matches the official BLS extract and every Gno replay matches its record: payroll mean 48.666 on the first print and 15.083 on the revision, best month 108.000, jobs added 584.000 as first published, benchmark revision −403.000, median hourly earnings 37.155, wage spread by the Gno operator 11.170, hiring trend −2.541 per month. Drift shows `jobs-added-2025` at 584.000 pinned and 181.000 on the revision.
- **A realm that notices.** The report realm cited 584,000 before the revision. Asked today, it replays its citation in Gno and says by itself that the data was corrected and the same method now gives 181.000.
- **Real wallet signing.** Contributions from the web app were signed with the real Adena extension on Onyx and confirmed by exact hash. [Wallet](docs/WALLET.md)
- **The website.** A Next.js app with every page a reader or contributor needs: home with the story graph, records, the atlas with an equivalent list, record, dataset, revision, method, composed method, compare, contribute, receipts, profiles, workspace, developers, methodology, evidence, status, brand, about, security and legal. Every record has a permalink, a share image and an embeddable badge. It works on phones and laptops, by keyboard and touch, in light and dark themes.
- **Proof you can check yourself.** Every run can be replayed in Gno, recomputed in the browser, and downloaded as a proof file that verifies offline or on the evidence page. Nothing has to be trusted, including us.
- **The read service.** Indexes realm events into SQLite, serves bounded pages, discovery, dataset manifests, replays, portable proofs and exact-hash receipts, and keeps serving saved proofs and receipts when the RPC node is down. It has strict startup checks, readiness budgets, private metrics, a tested backup and restore, and an [OpenAPI contract](docs/openapi.json). Load tests covered a synthetic 100,000-event index and sustained 973 requests a second locally. [Backend](docs/BACKEND.md)
- **Ready for mainnet.** `scripts/release.ps1` checks a network read-only, then simulates, prices and confirms every upload and call. The full story was rehearsed with it on the local chain and run with it on Onyx. [Mainnet runbook](docs/MAINNET.md)
- **The film.** A 1:48 demo built from the live site and the live chain, with an original score. Every number on screen is official data recorded on Onyx. [Watch](https://youtu.be/M3wEK-LuiBs) · [Script](docs/VIDEO.md)
- **Public site at no cost.** https://livinggraph.vercel.app reads from https://livinggraph-read.onrender.com on Onyx. No wallet is needed to read, replay or verify. [Hosting](docs/HOSTING.md)
- **Quality.** Gno tests for all five realms, 40 root tests, 20 web tests, type check, production build, and a UI sweep at 360, 768 and 1440 px in both themes with axe WCAG 2.2 AA checks. [README › Verify](README.md#verify)
- **Open source.** The repository is public under the MIT License.
- **Entered.** LivingGraph is submitted to the Gnome Tavern hackathon on DoraHacks, with a 1:48 demo film on YouTube.

## Open

1. **Mainnet deployment.** The read-only check matched the three Onyx signer addresses to the local keys, found 50 GNOT in each account, and confirmed that all five intended paths are absent on `gnoland-1`. The 24-step story has been rehearsed on a disposable Gno v1.9.0 chain. The release awaits the owner's approval to sign. [Mainnet runbook](docs/MAINNET.md) · [Preflight evidence](evidence/README.md#december-16-2026-mainnet-preflight)
2. **Separate role ownership.** The mainnet release uses the same three separate signing accounts as Onyx. Independent people running those roles remain a product goal.
3. **Hosting limits.** Render's free disk does not survive a restart, so the index rebuilds from its start height (about 6 minutes on Onyx) after a redeploy.
4. **Legal pages** are drafts for the owner's review.

What comes next is in the [roadmap](docs/ROADMAP.md).
