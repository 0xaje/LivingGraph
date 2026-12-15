# Roadmap

Updated 2026-12-15. Each item serves the central thesis: anyone can follow a result to the independently owned data and methods that produced it, reproduce it, and challenge it without asking permission. Items are ordered by dependency, not by size. "Done when" is the acceptance test. [Status](../STATUS.md) records what already runs.

## Where we are

On the Onyx testnet the full loop works with real signatures and official data. The 2025 BLS benchmark revision is published by a data steward, analysed by a method author, cited by a living report realm and challenged with an operator written in Gno, across five realms and three accounts. Owned and documented revisions, classic and composed methods, forks, pinned and latest runs, drift, Gno replay, browser recomputation, portable proofs, compare, discovery and receipts are all live. The site is public, and every page passes accessibility checks at three widths in both themes.

## Phase 0 · Launch (to December 18, 2026)

| Item | Done when |
|---|---|
| Mainnet deployment | All five realms are live on `gnoland-1`, verified byte for byte, with receipts in `evidence/deployment.json`. |
| Mainnet story with separate owners | Steward, author and challenger are three different accounts. Every recorded value, replay and drift matches the extract. |
| Public hosting | Done on free plans: the site on Vercel and the read service on Render, monitored through `/healthz`. Next: TLS edge limits and a durable volume. |
| CI on GitHub reviewed | The latest `main` run is green, including the web build and UI sweep. |
| Submission | Done: a 1:48 film and a written walkthrough that link live records and the evidence page. |

## Phase 1 · Harden the public release

- **Measured performance.** p95 indexed reads under 500 ms and interactions under 200 ms on a reference phone and network, measured on the public host. Done when the budgets are in CI or monitoring with alerts.
- **Archive and recovery.** An archive-capable RPC or a dedicated node, scheduled index backups with off-host copies, and a rehearsed restore on the public host.
- **Security review.** External review of the realms, the read service proxy and the signing flow. A bug reporting channel and final legal pages.
- **Gnoweb parity.** Every object readable and every action callable natively in Gnoweb, linked from each page, so the custom site is never the only way in.

## Phase 2 · Richer data and methods

- **More data shapes.** `decimal-series/2` (three places, 120 observations) is done ([ADR 0005](adr/0005-decimal-series-and-realm-operators.md)). Next: timestamped series, small tables and categorical columns. Old revisions keep their schema, and new types get a new schema version instead of changing old ones.
- **Large data off chain.** Content-addressed manifests (IPFS, DOI or HTTPS with a digest) with the digest, size and licence on chain. Retrieval and integrity checks run in the browser and the proof verifier.
- **More operations under the same bounds.** Median, low, first, last and trend are done in `bounded-stack/2`. Next: percentiles, standard deviation, windowed and per-period aggregates, simple regression. Each has a fixed work cost, Gno tests, a browser port and offline verification.
- **Explicit unit conversion.** A small reviewed unit registry. Conversions are visible steps in the program, never implicit.
- **Method versions.** Semantic versions on methods with immutable parent links, and "what changed" views between versions.

## Phase 3 · Permissionless extensions and applications

- **Compatible method realms.** A typed interface that independently deployed realms can implement, plus a registry that records their code identity. Contributors can extend LivingGraph without changes to its realms. Started: realm operators (`x:<name>`) are registered by any realm, called inside composed methods, replayed on chain, and named with their source digest in proofs (`chain/contrib/iqr`). Next: typed method realms beyond single operators.
- **Cross-realm dependency resolver.** Identity and schema checks at every edge, cycle rejection, and bounds on depth, fan-out and node count.
- **Shareable computational applications.** Embeddable live views built from records, such as a chart, a comparison or a small dashboard. Each keeps its replay and proof links. The reproducible badge is the first piece.
- **Developer kit.** A published SDK package, a Gno realm template for compatible methods, and runnable examples beyond `examples/inspect-run.mjs`.

## Phase 4 · Collaboration and discovery

- **Stale-result alerts.** Follow a dataset or method and see when an upstream revision makes your result outdated. One action reruns it on the latest revision, and the old one stays pinned and reproducible.
- **Challenges and reviews.** Structured, signed comments on a method or run (for example "wrong aggregation" or "unit mismatch"), linked to the fork or run that answers them.
- **Search and citations.** Full-text discovery across descriptions, sources and contributors. Exportable citations that name the chain, realm, ID and revision.
- **Teams and namespaces.** Shared namespaces for groups with clear ownership rules. Audit exports for institutions.

## Phase 5 · Independent trust and scale

- **Inclusion proofs.** Verify that a transaction is in a block without trusting one RPC node, using a light client or multiple independent nodes.
- **More than one indexer.** Independent projections that reconcile against each other, and a database option beyond single-writer SQLite.
- **As-of-block reads**, once the node exposes historical realm state reliably.

## Sustainability

The public protocol and basic contribution stay free, with no mandatory subscription or token gate. Revenue to explore once real users confirm the need: hosted indexing and archives, institutional service levels, and managed workspaces for research teams.
