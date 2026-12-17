# Roadmap

Updated 2026-12-17. Anyone can follow a result to the independently owned data and methods that produced it, reproduce it, and challenge it without asking permission. The engineering phases follow their dependencies. The post-hackathon product plan below defines what to build and what evidence should decide the next step. [Status](../STATUS.md) records what already runs.

## Where we are

The submitted app reads from Gno mainnet. The 2025 BLS benchmark revision was published by a data steward, analysed by a method author, cited by a living report realm and challenged with an operator written in Gno, across five realms and three accounts. Readers can open the original result, see how the revision changes it, replay the calculation and download a portable proof without a wallet. Contributors use the existing Adena signing flow. [Mainnet example](https://livinggraph.vercel.app/cr/gnoland-1/3) · [Deployment evidence](../evidence/deployment.json)

## Phase 0 · Launch (to December 18, 2026)

| Item | Done when |
|---|---|
| Mainnet deployment | All five realms are live on `gnoland-1`, verified byte for byte, with receipts in `evidence/deployment.json`. |
| Mainnet story with separate owners | Steward, author and challenger are three different accounts. Every recorded value, replay and drift matches the extract. |
| Public hosting | Done on free plans: the site on Vercel and the read service on Render, monitored through `/healthz`. Next: TLS edge limits and a durable volume. |
| CI on GitHub reviewed | The latest `main` run is green, including the web build and UI sweep. |
| Submission | Done: a 1:48 film and a written walkthrough that link live records and the evidence page. |

## Post-hackathon product plan

Keep the submitted app and DoraHacks entry as they are during judging. Begin commercial implementation and outreach after judging concludes and the owner authorizes the start. The mainnet example demonstrates that LivingGraph can preserve and replay a published figure. The paid pilot will test whether a team values having someone track its own figures through a revision.

### Who uses it and who pays

Start with economic research teams, policy publishers and labour-market data providers that publish recurring analysis based on public data. The buyer is the team responsible for a report or dashboard. When an upstream release changes a published figure, LivingGraph helps the team identify the affected result, calculate the revised figure and decide whether to update the report. Readers can follow the citation, reproduce the original result and download the proof for free. Data stewards and method authors continue to contribute through the public protocol.

### First commercial release

1. **Show the workflow on a For Publishers page.** Use the existing mainnet record to show how estimated U.S. payroll growth for 2025 changed from 584,000 to 181,000 jobs. Link both releases, show the pinned result alongside the revision, and give the reader access to replay, the downloadable proof and the embeddable badge.
2. **Accept a paid pilot request.** Ask for a work email, publication and link to a recurring chart or figure based on public data. Record requests in a private queue and track the agreed scope, invoice, next release date and delivery. Keep customer contact and billing information off-chain. A hosted invoice is enough for the first pilot.
3. **Deliver the first pilots manually.** Test a $300 fixed price to document one published figure and check it through its next scheduled release. Deliver a shareable record, sources for both releases, and a short note explaining what moved or stayed the same. Use the existing publishing, replay and proof flows. Quote the delivery date relative to the source release and log the work and direct costs.

### What earns the next investment

| Stage | What to build or test | Evidence to move forward |
| --- | --- | --- |
| First commission | Ask the initial five prospects for a recent revision that caused work, how often that happens, and who can approve the pilot. Offer the same scope at the test price. | A team names a figure and approves an invoice or purchase order. If nobody can name a figure they would pay to track, revisit the buyer or use case before building billing or a dashboard. |
| Recurring publisher service | Track selected figures and add revision alerts, team review, shared workspaces and recurring billing as needed. Choose the first feature based on the work customers repeatedly ask us to do. | A paid team uses the record in its work and asks LivingGraph to cover another release or figure. Track time per delivery, direct cost and renewal or expansion requests. |
| Paid contributor commissions | Match teams with analysts or data stewards for commissioned datasets, methods or independent checks. Start with manual scoping, attribution and payment. | Publishers repeatedly ask for specialist help and approve paid assignments. Consider marketplace workflows after the manual process has repeat demand. |

### Customer acquisition after judging

Start with individual conversations with the five researched teams. Ask which release affected a real chart, how the team caught it, and whether it had to update any published work. Keep prospects, replies, invoices and follow-ups in a private CRM or spreadsheet. An AI agent can research relevant publications, identify public business contact routes and draft outreach grounded in the prospect's work. A person reviews the research and approves each message before it is sent. Publish customer examples only with their permission.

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

The public protocol and basic contribution stay free to use. Public records, replay and proof downloads remain accessible without a subscription or wallet. Commercial income comes from services around those records.

- **LivingGraph revenue.** Charge for scoped pilots first, then for managed monitoring, publishing and team workflows once repeat demand is established. Hosted indexing, archives and institutional service levels are longer-term options when customers ask for them.
- **Contributor earnings.** Pay analysts and data stewards from customer-funded commissions for agreed deliverables. LivingGraph can charge a disclosed coordination fee when it manages a commission.
- **Gno.land activity.** Publishing datasets, revisions, methods and results generates mainnet transactions and applicable GNOT fees. Track those fees as delivery costs separately from customer invoices and contributor payouts.
