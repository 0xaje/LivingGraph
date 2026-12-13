# Security

Report issues privately to the repository owner through the private repository's configured contact channel. Include affected revision, impact and sanitized diagnostics. Never include wallet secrets, production credentials or confidential datasets.

Dataset writes use immediate caller ownership and expected versions. Models and runs are append-only. Limits cover slug length, observation counts and magnitudes, page sizes and RPC request duration. The deterministic calculation uses signed integer milli-units. No arbitrary execution is accepted by the web service or current realms. On-chain data and contributor addresses are public. Code and dataset credentials must stay off chain.

The read service validates the expected chain and treats the node as the source of state. Computational reproducibility is distinct from factual validity, data ownership rights and a cryptographic inclusion proof. Contract/event provenance needs separate transaction indexing for convenient lookup. Public deploy gates include namespace authority, data privacy review, gas/storage measurement, verified confirming transactions and independent wallet/network review.
