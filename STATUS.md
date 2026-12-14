# LivingGraph status

## Verified

LivingGraph includes append-only datasets, model authorship and forks, version-pinned runs, Gno replay, and a browser graph with exact revision inspection and comparison. The **Contribute** workspace signs publication, model and run actions in Adena. The **Transactions** workspace verifies exact receipts against the configured chain and links LivingGraph execution events to runs. Local browser verification used an Adena provider fixture backed by two real disposable Gno signers. See [wallet signing](docs/WALLET.md) and [evidence](evidence/README.md).

## Release gates

1. Mainnet is the judging target. The public RPC reported gnoland-1 and verified a pre-existing mainnet receipt in a read-only check. Deployment and the real Adena popup rehearsal await the funded deployer, second demo account and namespace. See [the mainnet runbook](docs/MAINNET.md).
2. Add chain-wide transaction discovery and complete graph paging. The browser covers the first 20 datasets, first 20 models, and latest 20 runs. Search operates within that window. Direct links can read older objects by identifier. Historical results pin immutable data revisions. As-of-block views still need independent VM/RPC verification.
3. Define compatible modules, rich schemas, budgeted dependency traversal and stable app integrations based on the narrow verified architecture.
4. Complete accessibility review with assistive technology, production hosting, marketing assets and published demonstration materials after shared-chain validation.

The existing GitHub repository is private. Public release, real-fund spend, mainnet deployment and a competition submission require the owner's approval. See [competition research](docs/RESEARCH.md) for the official deadline, mainnet requirement and source links.
