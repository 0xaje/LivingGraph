# LivingGraph engineering instructions

Start with git status, the latest commits, and STATUS.md in the actual checkout. Read MASTER_AGENT_PROMPT.md for the full product directive. Use the product spec and accepted ADRs to resolve scope and interface questions. Check current upstream docs and source when behavior depends on a Gno release.

Preserve the exact identities needed for reproducibility: chain, realm and protocol identity, immutable model definition, resolved dataset revision, input schema, and arithmetic semantics. Authorize protected writes from the immediate caller; treat the transaction origin as attribution only where applicable. Keep the published schema backwards compatible and add a version for incompatible changes. Never pass shared writable state across the realm boundary. Use bounded paging, inputs, arithmetic, and graph traversal.

Every UI status must reflect the actual source of evidence. Label development data. Differentiate local, testnet and mainnet. Keep the app usable on keyboard and touch, in both themes, and alongside the native Gnoweb entry points. Review graph changes using the linear list as an equivalent way to navigate.

Run verification from README.md and record the command, tool version, environment and outcome in evidence. Update STATUS.md after meaningful work and CHANGELOG.md for user-visible changes. Save architectural decisions as ADRs. Commit coherent changes and record actual contributions only. Keep secrets out of source, logs, chat, fixtures and evidence. Changes to visibility, mainnet deployment, spending and submissions require the owner's authorization.
