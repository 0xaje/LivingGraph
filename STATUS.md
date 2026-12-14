# LivingGraph status

Updated 2026-12-14. Evidence for each claim is in [evidence/README.md](evidence/README.md).

## Verified

- **On a public network.** The dataset, model and compute realms are deployed on the Onyx testnet (`onyx-1`) under `g1ejfrgs5k3c6375jzz7laynqcajr3r495g9wmzj`. They were verified byte for byte against commit `2aa73aa`. The full demonstration is recorded there in 13 transactions, two documented datasets with a correction, a classic method and its fork, and a composed method. Two of the transactions are the fork and its run, signed from a second account through the web app with the **real Adena extension**. All five runs replay in Gno with a match: 20.000, 36.000, 5.000, 48.000 and composed 16.000. All five downloaded proofs verify offline and in the browser. The hosted index on Onyx was current with zero lag.
- **The product frontend** (`web/`, Next.js 16) covers every route in the frontend design specification against the read service. The routes include home, records, atlas with an equivalent list, record, dataset, revision, method, composed method, compare, contribute, receipts, profiles, workspace, developers, methodology, evidence, status, brand, about, security and draft legal pages. The UI sweep covers 360, 768 and 1440 px in both themes with reduced motion and axe WCAG 2.2 AA checks. It passes on the local development chain (156 checks) and against Onyx (90 checks).
- **The backend.** It covers immutable documented revisions, unit-checked composition in a bounded stack language, durable realm-scoped discovery, dataset manifests, portable proofs, and saved receipts during RPC outages. Hosted mode adds strict startup, an archive preflight, readiness budgets, private metrics, and a tested SQLite backup and restore. A loopback load suite covers discovery over a synthetic 100,000-event index. [Backend guide](docs/BACKEND.md) · [Hosting](docs/HOSTING.md)
- **Checks** (README › Verify): Gno tests for all three realms, 36 root tests, `npm run check`, 19 web tests, type check, production build and the UI sweep. CI runs the same steps. Its first run with the web steps has not been reviewed in this environment.
- **Public site at no cost.** The web app is live at https://livinggraph.vercel.app (Vercel Hobby) and reads from https://livinggraph-read.onrender.com (Render free plan, `render.yaml`) on Onyx. A free UptimeRobot monitor requests `/healthz` every 5 minutes so the service does not sleep. Every route answered, a run replayed in Gno with a match on the live page, a proof downloaded from the site verified offline, `/metrics` stays private and the index reached the head with zero lag. [Evidence](evidence/README.md) · [Hosting](docs/HOSTING.md)
- **Mainnet preparation.** The staged sources match Onyx byte for byte. `scripts/release.ps1` checks a network read-only and simulates, prices and confirms each upload or call. Its signing path was exercised end to end on the local chain. [Mainnet runbook](docs/MAINNET.md)

## Open

1. **Mainnet deployment.** According to the organizer's December 11 update, judging and prizes require a mainnet deployment. The deployer has no mainnet balance yet; the estimated budget is about 7 GNOT. Uploads and the demonstration wait for funds and the owner's explicit approval. The final funding screening closes December 16 at 02:00 WAT, and submissions close December 18 at 02:00 WAT. [Research](docs/RESEARCH.md)
2. **Hosting limits.** Render's free disk does not survive a restart, so the index rebuilds from the start height (about 6 minutes on Onyx) after any redeploy. The 750 free instance hours a month are shared across the account's Render services. Performance budgets have not been measured under load on public infrastructure. [Hosting](docs/HOSTING.md)
3. **Independent ownership on mainnet.** On Onyx one deployer published both the datasets and the base method. A mainnet demonstration is stronger with separate data, method and challenger accounts.
4. **Legal pages** are drafts for the owner's review. Repository visibility, real-fund spending and the competition submission need the owner's approval.

Longer-term work is in the [roadmap](docs/ROADMAP.md).
