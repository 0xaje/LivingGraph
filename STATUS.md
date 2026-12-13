# LivingGraph status

## Verified

The first implementation includes append-only datasets, model authorship and forks, signed latest and version-pinned runs, historical Gno replay, Gnoweb rendering, and a browser graph with a list, exact revision inspection, independent replay and comparison. Recorded runs have direct chain- and realm-scoped links, and the browser can request a read-only replay from Gno. Local verification used two separate signers, real transactions, Node adapter checks, and Chromium at desktop and mobile widths. See [evidence](evidence/README.md).

## Release gates

1. Mainnet is the judging target. The public RPC reported gnoland-1. Wait for the owner to receive mainnet GNOT and confirm the deployer and namespace. See [the mainnet runbook](docs/MAINNET.md). Onyx remains available for rehearsals.
2. Add wallet confirmation states and indexed transaction evidence. Writes currently use Gnoweb. The browser covers the first 20 datasets, first 20 models, and latest 20 runs. Search operates within that window. Direct links can read older objects by identifier. Exact historical data is pinned by immutable revision. As-of-block views still need independent VM/RPC verification.
3. Define compatible modules, rich schemas, budgeted dependency traversal and stable app integrations based on the narrow verified architecture.
4. Complete accessibility review with assistive technology, production hosting, marketing assets and published demonstration materials after shared-chain validation.

The existing GitHub repository is private. Public release, real-fund spend, mainnet deployment and a competition submission require the owner's approval. See [competition research](docs/RESEARCH.md) for the official deadline, mainnet requirement and source links.
