# LivingGraph status

## Verified

The first implementation includes append-only datasets, model authorship and forks, signed latest and version-pinned runs, historical Gno replay, Gnoweb rendering, and a browser graph with a list, exact revision inspection, independent replay and comparison. Local verification used two separate signers, real transactions, Node adapter checks, and Chromium at desktop and mobile widths. See [evidence](evidence/README.md).

## Release gates

1. Onyx needs a funded authorized signer and an owned namespace. Stage packages, deploy dataset before model, confirm activation and commit public receipts for the demonstration. The Onyx RPC chain ID was verified.
2. Add wallet confirmation states and indexed transaction evidence. Writes currently use Gnoweb. The browser covers the first 20 datasets, first 20 models, and latest 20 runs. Search and selection operate within that window. Exact historical data is pinned by immutable revision. As-of-block views still need independent VM/RPC verification.
3. Define compatible modules, rich schemas, budgeted dependency traversal and stable app integrations based on the narrow verified architecture.
4. Complete accessibility review with assistive technology, production hosting, marketing assets and published demonstration materials after shared-chain validation.

The existing GitHub repository is private. Public release, real-fund spend, mainnet deployment and a competition submission require the owner's approval. See [competition research](docs/RESEARCH.md) for the reported deadline, mainnet requirement and source limits.
