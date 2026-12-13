# Credentials and services

| Service | Purpose and status | Configuration and permissions | Cost and alternative |
|---|---|---|---|
| [GitHub](https://docs.github.com/en/authentication) | Required for remote version control | Existing private repository access with Contents write. Use connector or Git Credential Manager. No project token variable. | Existing account. Local checkout works independently. |
| [Onyx RPC](https://docs.gno.land/resources/gnoland-networks/) | Required for public testnet reads and signed submissions | LIVINGGRAPH_RPC_URL and LIVINGGRAPH_CHAIN_ID. Public HTTPS needs no key. Verify chain in /status before writes. | Public service. Local devnet is the development alternative. |
| [gnokey](https://docs.gno.land/users/interact-with-gnokey/) | Required for scripted test deployment and independent contributors | Local OS/keybase only. Require package namespace authority and faucet funds. Keys and passwords never enter environment examples, source or chat. | Test faucet funds. Isolated local chain needs no public funds. |
| [Faucet](https://faucet.gno.land/) | Testnet deploy funds | Fund public wallet address for onyx-1. No wallet secret. Availability can vary. | Test funds only. |
| [Adena/GnoConnect](https://docs.gno.land/resources/gnoconnect/) | Optional browser signing, currently via Gnoweb actions | User approves each request and network inside wallet. No site-owned signing secret. | Optional client. gnokey alternative. |
| [Onyx indexer](https://docs.gno.land/resources/gnoland-networks/) | Planned public evidence projection | Use the public GraphQL endpoint or own indexer after validating event hydration. | No paid provider selected. Build against RPC first. |
| Frontend hosting | Required for a public frontend, local server works now | Node-compatible host, public read-only RPC config. Domain, traffic, monitoring and credential needs depend on chosen provider. | No purchase or provider selected. |
| Mainnet | Needed for the reported competition requirement | Explicit approval, verified package authority and deployment funds. No mainnet settings in the local defaults. | Real on-chain fees. Onyx remains the test environment. |
