# LivingGraph status

## Verified

LivingGraph opens with a live execution trail from the configured Gno chain. Visitors can follow the latest recorded result, replay a historical run, compare forked methods on one revision, and inspect the input observations. The explorer retains a graph and a list. The **Contribute** workspace signs publication, model and run actions in Adena. The **Transactions** workspace verifies exact receipts against the configured chain and links LivingGraph execution events to runs. Local browser verification used an Adena provider fixture backed by two real disposable Gno signers. See [design](DESIGN.md), [wallet signing](docs/WALLET.md) and [evidence](evidence/README.md).

## Release gates

1. Mainnet is the judging target. The public RPC reported gnoland-1 and verified a pre-existing mainnet receipt in a read-only check. Deployment and the real Adena popup rehearsal await the funded deployer, second demo account and namespace. See [the mainnet runbook](docs/MAINNET.md).
2. Chain-wide transaction discovery, browser paging, and general as-of-block state are follow-up work. The read API supports stable collection membership across appends and historical replay through immutable dataset versions. The current browser still shows the first 20 datasets, first 20 models, and latest 20 runs. Direct links can read older objects by identifier.
3. Define compatible modules, rich schemas, budgeted dependency traversal and stable app integrations based on the narrow verified architecture.
4. Complete accessibility review with assistive technology, production hosting, marketing assets and published demonstration materials after shared-chain validation.

The existing GitHub repository is private. Public release, real-fund spend, mainnet deployment and a competition submission require the owner's approval. See [competition research](docs/RESEARCH.md) for the official deadline, mainnet requirement and source links.
