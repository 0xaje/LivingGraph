# Changelog

## Unreleased

- The landing page features the confirmed mainnet payroll records. The wallet sheet can retry Adena detection and the site allows the official Chrome extension to load its page bridge.

- Classic result pages can use the live graph if a related-object request fails. The landing page reports unavailable data without showing false comparisons or development values.

- Mainnet preflight checks each funded Onyx signer and all five destination paths. Mainnet release steps ask before signing a simulation and again before broadcast, with a receipt journal for safe resume after GPAS. CI rehearses the release on Gno v1.9.0.
- The browser CI sweep checks the live BLS fixture routes and expected HTTP statuses. Readers can focus observation charts to scroll them with the keyboard.

- Datasets can hold up to 120 observations with three decimal places (`decimal-series/2`). Integer datasets, methods and proofs are unchanged.
- Composed methods gain `median`, `low`, `first`, `last` and `trend`, and can call operators written in Gno by other realms (`x:<name>`). The developers page lists the operators registered on the network.
- Record pages and badges say what the same method gives on the latest revision when the data was revised after a result was recorded.
- Realms can record runs and cite them. `chain/contrib/report` is a living report that notices corrections; `chain/contrib/iqr` contributes an interquartile range operator.
- The reference story now uses official data: the U.S. Bureau of Labor Statistics 2025 benchmark revision of payroll employment, signed by three separate accounts. `scripts/release.ps1 story` signs it on a public network with one key per role.
- Contribute accepts decimals and up to 120 observations.
- The README opens with the demo video, the problem, the solution, why Gno.land, diagrams, screenshots and the live results on Onyx, followed by a five-minute guide for judges.
- LivingGraph is released under the MIT License. The terms page says so.
- The documentation describes the live BLS story throughout: status, demonstration, mainnet runbook, backend examples, roadmap and contributing guide.
- LivingGraph is public at https://livinggraph.vercel.app, reading the Onyx testnet through a read service on Render's free plan.
- The evidence index now keeps scanning while it is behind instead of pausing five seconds per window, and it skips redundant head checks. A full Onyx rebuild went from about 134 to about 330 blocks a minute from a home connection.
- Ready for free public hosting: a `Dockerfile` and Render Blueprint (`render.yaml`) for the read service, a build step that bundles the manifest and API contract into the web app for Vercel, and an optional `LIVINGGRAPH_METRICS_TOKEN` that keeps `/metrics` private on a public port.
- The Evidence page lists every recorded deployment and demonstration transaction, linked to its receipt, and no longer says that no public deployment exists.
- Added `scripts/release.ps1` for checked, simulated and confirmed gnokey releases, and a roadmap (`docs/ROADMAP.md`). Brought the status, design, wallet, demo, backend, credentials and mainnet docs in line with the web app and the Onyx results.
- Recorded the Onyx testnet contributions, including the first fork and run signed through the web app with the Adena extension.
- Fixed "Record a run of …" on a Contribute receipt, which appeared to do nothing.
- Long testnet realm paths in page labels now wrap on phones instead of pushing the page sideways.
- Added strict hosted startup, archive preflight, readiness budgets, and private Prometheus metrics.
- Added live SQLite backups and an offline restore rehearsal for saved proofs and receipts.
- Extended CI to cover all three realm test suites and publish commit-linked evidence. Documented the read API in OpenAPI and added a runnable proof example.
- Added the Next.js product frontend in `web/`: home, records library, atlas graph with an equivalent sortable list, record pages with Gno and browser replay, dataset and revision diff pages, classic and composed method pages with fork trees and a methods × revisions matrix, side-by-side compare with a one-variable verdict, a five-step Contribute flow with live validation and previews, receipts, public profiles and a personal workspace.
- Added developer, methodology, evidence, network status, brand, about, security and draft legal pages, with an in-browser proof verifier that checks a downloaded proof with Web Crypto.
- Added share images for records, datasets, methods and receipts, an embeddable reproducible badge, and 404, error and offline states.
- Added `scripts/dev-chain.mjs`, a persistent seeded development chain for frontend work, and a UI sweep for overflow and WCAG 2.2 AA across routes, widths and themes.
- Mapped realm panics for compute, documentation and ownership failures to plain receipt reasons.
- Bounded RPC response bytes and concurrent reads, shared identical in-flight RPC requests, made committed receipt parsing fail closed on malformed LivingGraph events, and batched index block metadata reads.
- Optimized sparse discovery prefixes on the persistent index while preserving pagination and deduplication.
- Added a repeatable loopback backend load suite, including discovery over a synthetic 100,000-event index.
- Added bounded, contributor-defined methods with immutable dataset pins, composition, forks and replay in a separate compute realm.
- Added immutable revision documentation and backend unit checks for compatible arithmetic across contributed methods.
- Added durable event discovery, dataset manifests, downloadable run evidence, offline verification, and saved receipt lookup during RPC outages.
- Added service liveness, readiness, index progress, and bounded HTTP read concurrency.
- Added backend collection paging that remains stable across appends, plus a deployment check for callable APIs and exact staged source matches.
- Preserved access to revisions for a dataset whose ID is `list` by giving it a route distinct from collection paging.
- Established LivingGraph's product, architecture, research and brand direction.
- Added versioned dataset publication, deterministic cross-realm models, separately owned forks and immutable recorded executions.
- Added a read-only explorer and native Gnoweb workflows.
- Added exact contribution links and read-only replay in the Gno model realm.
- Added a read-only mainnet preflight and verified both signed package uploads on a disposable local chain.
- Added an Adena contribution workspace with account and chain checks before signing.
- Added committed, failed and pending transaction states, shareable receipts, and links from recorded execution events to their runs.
- Made live Gno execution the first screen, with an interactive walkthrough, actual realm replay, a same-input method comparison, and exact input observations.
- Redesigned the explorer, evidence, and contribution screens in the new LivingGraph visual system.
