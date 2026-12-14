# Credentials and services

| Service | Purpose and status | Configuration and permissions | Cost and alternative |
|---|---|---|---|
| [GitHub](https://docs.github.com/en/authentication) | Required for remote version control | Existing private repository access with Contents write. Use connector or Git Credential Manager. No project token variable. | Existing account. Local checkout works independently. |
| [Onyx RPC](https://docs.gno.land/resources/gnoland-networks/) | Required for public testnet reads and signed submissions | LIVINGGRAPH_RPC_URL and LIVINGGRAPH_CHAIN_ID. Public HTTPS needs no key. Verify chain in /status before writes. | Public service. Local devnet is the development alternative. |
| [gnokey](https://docs.gno.land/users/interact-with-gnokey/) | Required for scripted test deployment and independent contributors | Local OS/keybase only. Require package namespace authority and faucet funds. Keys and passwords never enter environment examples, source or chat. | Test faucet funds. Isolated local chain needs no public funds. |
| [Faucet](https://faucet.gno.land/) | Testnet deploy funds | Fund public wallet address for onyx-1. No wallet secret. Availability can vary. | Test funds only. |
| [Adena/GnoConnect](https://docs.gno.land/resources/gnoconnect/) | The original LivingGraph contribution calls use the injected Adena browser extension | The user approves the network and request. The release needs a funded real-extension rehearsal. Compute writes use Gnoweb Actions or gnokey. | The backend needs no wallet secret. |
| Archive RPC and SQLite index | LivingGraph projects realm events and portable evidence from Gno | Use `LIVINGGRAPH_RPC_URL`, `LIVINGGRAPH_INDEX_DB`, and `LIVINGGRAPH_INDEX_START_HEIGHT`. Select an RPC that retains the required block history and mount a persistent local volume. | A dedicated node is an alternative to a hosted RPC. |
| Backend hosting | Long-lived Node process, private metrics and persistent evidence storage | See the [hosted backend runbook](HOSTING.md). Hosting and monitoring credentials depend on the chosen provider. | A public provider and domain have yet to be selected. |
| Mainnet | Needed for the reported competition requirement | Explicit approval, verified package authority and deployment funds. No mainnet settings in the local defaults. | Real on-chain fees. Onyx remains the test environment. |
