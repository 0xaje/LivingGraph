# Product specification

## Mission and audience

LivingGraph lets independent contributors publish data and executable methods that other people can inspect, reuse and challenge. Source files, changing upstream datasets, ambiguous notebook state and missing execution provenance make otherwise useful results hard to reproduce. LivingGraph sits between a research workspace and public infrastructure. Its primary artifact is the relationship among authors, immutable revisions, executable definitions and results.

- Data steward Noor publishes a dataset and appends a correction. Consumers can keep their original revision or opt into recomputation.
- Method author Sam creates a compatible computation and shares its output. Another contributor forks the method without requesting edit access.
- Reviewer Paz opens the dependency graph from a result, inspects the authors and exact inputs, reproduces the result, and compares a fork against the same revision.
- Application developer Jo discovers typed modules, validates dependencies and uses a supported API or static Gno import to build a shareable application.

The trust proposition is computational reproducibility. Source credibility, data validity, licensing and interpretation remain independent questions.

## Functional requirements and acceptance

| Capability | Desired outcome | Acceptance |
|---|---|---|
| Objects and ownership | Independently owned datasets, models, forks and applications | Each public object names its contributor and immutable identity. Unauthorized edits fail at the authoritative layer. |
| Dataset revisions | Separate latest and pinned reads, schema and content digest | Concurrent appends reject stale expectations. Previous snapshots and manifests stay retrievable. |
| Computation | Independently deployed compatible modules and transparent execution | Code identity, deterministic inputs, result encoding and resource budget are explicit. |
| Composition | Narrow cross-realm entry points and resolvable typed dependencies | Every execution resolves a bounded DAG with cycle and schema validation. |
| Reproduction | Replay against exact historical code and input identities | A historical run still reproduces after one or more upstream updates. Degraded availability is visible. |
| Fork and compare | Publish separately owned successors and compare on common inputs | Parent identity remains immutable. Comparisons explicitly surface schema, unit, input or revision differences. |
| Discovery | Search, filter, follow lineage and inspect contributors | A result is reachable through the graph or accessible list. Empty, partial and stale results are explicit. |
| Distribution | Stable dataset, model, execution and app permalinks | Shared routes open independently. Developer templates have a real runnable example. |
| Gno and wallet | Gnoweb reads, approved wallet writes, transaction evidence | Network, account, operation and confirmation are presented. Evidence maps execution events to transactions. |
| Workspace | Publish, manage, compare and reuse with minimal navigation | First-time users can complete each key journey. Technical details are available in context. |

## Experience map

The landing page introduces the thesis and links into a working graph. The explorer combines searchable results, relationships and an object inspector. Dataset and model pages give ownership, versions, methods and dependencies. Publishing, model creation, execution, reproduction, forking and comparison use focused workspaces with signer, arguments and provenance visible before submission. An evidence page exposes the event, chain, block and transaction. Contributor profiles and a personal workspace group owned artifacts. The developer portal covers schemas, templates, RPC, integration and app links. Settings cover theme, network and wallet state. About, support, onboarding and security explain the product and realistic trust boundaries.

## Requirements for a mature release

Target WCAG 2.2 AA, reduced motion, usable keyboard focus and 320 CSS-pixel layouts. Target p95 indexed reads under 500 ms and interaction latency under 200 ms on an agreed reference device and network. Validate these budgets under load. Measure package execution and storage growth against real Gno limits before raising caps. Use explicit deadlines/timeouts, bounded result windows, replayable indexing, recovery and error budgets. Use a history-capable node or independent archives for old state where needed. Cache public immutable content by chain ID and exact artifact identity, never by a floating alias alone. Filter graph fan-out and progressively fetch neighborhoods.

Threats include stale writes, spoofed network, off-chain data substitution, imposter realms, malicious dependencies, unbounded work, disclosure of contributor secrets and misread proof claims. Separate search/indexer availability from chain correctness. Users sign through a verified wallet, and the service never takes custody. See SECURITY.md and architecture.

## Roadmap and sustainability

1. Prove the two-realm boundary and a real end-to-end result with signed local and Onyx calls. Make historical and fork behavior visible in Gnoweb and the graph.
2. Add verified wallet flows, indexed transaction evidence, stable routes, paginated discovery, user workspaces and deployment checks. Measure accessibility and performance.
3. Define content-addressed off-chain data manifests and independently deployed module compatibility. Validate DAG resolution, deployment identity and admission limits before widening execution.
4. Support app distribution, team and research workflows, public audit exports, monitoring and archive resilience. Evaluate community governance and interoperation after the protocol stabilizes.

The public protocol should support independent clients. Explore revenue from hosted indexing, institutional SLA and managed contributor workspaces after verifying user needs and unit costs. Avoid mandatory subscriptions or token incentives for basic public contribution.
