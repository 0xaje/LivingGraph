# Contributing

LivingGraph is built on one belief: anyone should be able to follow a number back to the data and method that made it, check it, and challenge it without asking permission. Contributions that serve that belief are welcome.

**Contribute on chain.** You do not need this repository to take part. Open the [live app](https://livinggraph.vercel.app), connect Adena, and publish a dataset, write a method, fork someone else's, or record a run. Your work is yours, under your own address, and nobody can edit it but you.

**Contribute code.**

- Read [AGENTS.md](AGENTS.md), [STATUS.md](STATUS.md) and the relevant [architecture decision](docs/adr).
- Describe the outcome for users, the compatibility impact, and how you verified the change. Run the checks in [README › Verify](README.md#verify).
- Changes to protocol identity, authorization, evidence or schema need executable verification and documentation. Published schemas stay backwards compatible; an incompatible change gets a new version.
- Use development accounts for fixtures and record only what has actually run.
- Use descriptive commits with accurate authorship.

Report security issues privately, as described in [SECURITY.md](SECURITY.md). By contributing you agree that your contribution is released under the [MIT License](LICENSE).
