# ADR 0001 · Use explicit Gno composition and canonical integer series

**Decision.** Separate version ownership from model authorship with distinct Gno realms. Start with a static import, two immutable algorithm choices and bounded signed integer observations. Use the immediate user caller for authorization and scalar returns across the boundary. Add an independent browser calculation against pinned values for transparent inspection.

**Rationale.** The architecture can demonstrate the central ownership/reproduction claim on Gno without placing arbitrary code or unbounded inputs on the critical path. Static imports also expose the composition in Gnoweb source.

**Alternatives considered.** A single realm simplifies local development and loses evidence of the actual realm boundary. Dynamic package lookup has no validated design here. React and Next.js may become useful with deeper routed workspaces, but this explorer can use browser modules, semantic DOM and Canvas connections, a keyboard-accessible list, and a small same-origin proxy. These choices have no package-install dependency and can be reevaluated as flows grow.

**Consequences.** New algorithm code needs new compatible Gno code and a reviewed namespace strategy. General DAGs, schema negotiation, external module registration and code-hash evidence remain staged work.

**Update (2026-12-14).** The product frontend later moved to Next.js once the routed workspaces grew. See [ADR 0004](0004-next-frontend.md). The compute realm in [ADR 0003](0003-projected-evidence-and-bounded-compute.md) added general bounded composition.
