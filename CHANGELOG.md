# Changelog

## Unreleased

- Added strict hosted startup, archive preflight, readiness budgets, and private Prometheus metrics.
- Added live SQLite backups and an offline restore rehearsal for saved proofs and receipts.
- Extended CI to cover all three realm test suites and publish commit-linked evidence. Documented the read API in OpenAPI and added a runnable proof example.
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
