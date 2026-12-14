# ADR 0002 · Sign in Adena and verify receipts from the configured node

**Decision.** Use the injected Adena provider for browser signing and sending. The app offers only four configured zero-transfer realm calls. It rechecks the account, chain and realm deployment when approving the reviewed action. Adena owns the signing keys, approval and fee estimation. The server exposes a read-only exact-hash lookup.

**Evidence.** After a wallet reports a hash, the tracker queries the same chain that supplies the graph. It verifies the SHA-256 digest of the returned raw transaction and uses the committed execution result for the final status. Only events of the configured LivingGraph realms get contribution links. Browser storage keeps recent hash references. The node is the source of confirmation, so the UI treats missing or unavailable results as unresolved.

**Alternatives.** Server-side signing would require custody. An indexer is appropriate for searching transactions or tracking other accounts automatically. Exact RPC lookup can support the demo and native deployment receipts without adding an indexing service.

**Tradeoff.** This integration targets Adena's injected API. Disposable browser fixtures exercise the signing request and real chain receipts. A funded operator must approve the extension in the actual release browser. Receipt verification trusts the selected node for inclusion and execution.

**Update (2026-12-14).** The web app now offers the compute calls too. The real extension approved a fork and a run on Onyx at blocks 1,853,001 and 1,853,112. See [evidence](../../evidence/README.md).
