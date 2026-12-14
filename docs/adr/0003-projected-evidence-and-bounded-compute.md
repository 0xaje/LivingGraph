# ADR 0003 · Durable evidence and bounded computation

**Decision.** Use a separate compute realm for immutable, contributor-defined programs over pinned `integer-series/1` inputs. Execute a fixed-point stack language with explicit work, depth and magnitude bounds. A dependency must already exist. Keep the original mean and peak realm and transport contract stable. Build the optional durable discovery projection from block transaction order and execution results. Reconcile recognized events and independently replay runs before advancing an atomic SQLite checkpoint.

**Rationale.** Keeping programs separate preserves existing replay and links while enabling composition now. A fixed instruction set allows independent offline replay without compiling or running supplied Gno in the web service. The chain remains authoritative. The projection can be recreated and still serves verified evidence when RPC goes down.

**Consequences.** SQLite supports a persistent single-writer deployment. Disaster recovery needs a node retaining the original block history. A source digest observed through one RPC does not establish a light-client inclusion proof. The current stack protocol covers integer-series analytics only. Broader type schemas and compatible module dispatch need their own versioned contracts.
