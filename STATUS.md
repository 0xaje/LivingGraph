# LivingGraph status

## Verified

LivingGraph opens with a live execution trail from the configured Gno chain. Visitors can follow the latest recorded result, replay a historical run, compare forked methods on one revision, and inspect the input observations. The explorer retains a graph and a list. The **Contribute** workspace signs publication, model and run actions in Adena. The **Transactions** workspace verifies exact receipts against the configured chain and links LivingGraph execution events to runs. Local browser verification used an Adena provider fixture backed by two real disposable Gno signers. See [design](DESIGN.md), [wallet signing](docs/WALLET.md) and [evidence](evidence/README.md).

The backend supports immutable revision documentation, unit checks for contributor-defined composition, durable realm-scoped discovery, dataset manifests, portable proof, and saved receipt lookup during outages. A three-realm signed rehearsal verified code identity, original replay, composed replay, dependency and unit rejection, and index recovery. [Backend API and operator guide](docs/BACKEND.md)

The backend passed loopback load and defensive checks, including discovery over a synthetic 100,000-event index, overload recovery, response-size limits, and strict receipt validation. [Measured local results](evidence/README.md)

Hosted mode now requires the complete deployment configuration and has an archive preflight, readiness budgets, private metrics, and a tested SQLite backup and restore path. CI runs the three Gno unit suites and publishes commit-linked rehearsal evidence. [Host and restore the backend](docs/HOSTING.md)

## Release gates

1. The three realms are deployed on the Onyx testnet under `g1ejfrgs5k3c6375jzz7laynqcajr3r495g9wmzj` and verified byte for byte against commit `2aa73aa`; the demo contributions are recorded there, including a fork and run signed through the web app with the real Adena extension, and all replays and proofs verify. Mainnet is the judging target. The public RPC reported gnoland-1 and verified a pre-existing mainnet receipt in a read-only check. Deployment and the real Adena popup rehearsal await the funded deployer, second demo account and namespace. See [the mainnet runbook](docs/MAINNET.md).
2. Production scale and security remain to be validated against the chosen hosting and archive RPC. General as-of-block views, additional data schemas, compatible external modules and independent inclusion proofs remain protocol roadmap items.
3. The Next.js frontend in `web/` covers every route in the frontend design spec against the read service, including composed methods, documented revisions, discovery, proofs and saved receipts. It was verified on the local development chain only. A real Adena extension signature, hosted deployment and public launch remain open; the legal pages are drafts for the owner's review.

The existing GitHub repository is private. Public release, real-fund spend, mainnet deployment and a competition submission require the owner's approval. See [competition research](docs/RESEARCH.md) for the official deadline, mainnet requirement and source links.

## Mainnet readiness (2026-12-14)

Prepared but not deployed. The staged sources match Onyx byte for byte. `scripts/release.ps1` has been tested on the local chain, and the read service settings are ready apart from the start height. The deployer has no mainnet balance yet. The estimated budget is about 5 GNOT for the three uploads plus about 2 GNOT for the demonstration calls. Deployment waits for the owner's funds and explicit approval.
