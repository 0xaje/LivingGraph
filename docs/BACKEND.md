# Backend API and operations

## Deployable services

LivingGraph uses three Gno realms. Dataset owns immutable signed integer-series revisions. Model retains the fixed mean and peak protocol. Compute lets contributors publish immutable stack programs with pinned inputs, fork them under independent ownership, and compose already-published methods. The read service serves the public API and can build a durable SQLite projection from Gno blocks. Account keys and signing remain with gnokey or Adena.

Set `LIVINGGRAPH_RPC_URL`, `LIVINGGRAPH_CHAIN_ID`, `LIVINGGRAPH_DATASET_REALM`, `LIVINGGRAPH_MODEL_REALM`, `LIVINGGRAPH_COMPUTE_REALM`, and `LIVINGGRAPH_GNOWEB_URL` for the same deployment. Serve the API with Node.js 22.13 or newer. The compute realm and index are opt-in in local development so existing deployments continue to serve their original routes.

For a full backend deploy, set `LIVINGGRAPH_INDEX_START_HEIGHT` to the block of the first LivingGraph package upload and `LIVINGGRAPH_INDEX_DB` to a file in an existing persistent directory. Supply an RPC that retains `block` and `block_results` from that height and serves the realm VM reads. A block commits to SQLite only after the selected realm events reconcile with the records and each run reproduces. Observed RPC block hashes and the deployment identity guard resume against a different chain or missing history.

## API

The [OpenAPI contract](openapi.json) covers the existing read paths. `node examples/inspect-run.mjs <origin> <run-id>` reads a proof, verifies it offline and checks the independent receipt response for the same chain and realm. Use `--kind compute-run` for a composed run.

| Endpoint | Behaviour |
| --- | --- |
| `/healthz` | Process liveness. |
| `/readyz` | Checks the configured realms and reports current index state. Returns `503` when a configured index is still catching up or degraded. |
| `/api/index/status` | Deployment, starting height, checkpoint, observed head, lag, last check time and state. |
| `/api/discovery?kind=compute-run&q=jobs&limit=20` | Indexed publications and runs by kind, object ID prefix, related dataset or method prefix, and optional contributor `owner`. Kinds are `dataset`, `model`, `run`, `compute-method`, and `compute-run`. Pass the returned `nextBefore` as `before` with the same filters. Each row includes the committed hash, block and event position. |
| `/api/dataset-manifest?id=us-payrolls-2025&version=1` | Immutable series contents, publisher, canonical input encoding, declared unit, source and license, and SHA-256 digests. |
| `/api/run-proof?id=1&download=1` | Portable recorded run proof with input digest, replay, realm source digests, block and event fields, and raw transaction bytes. Add `kind=compute-run` for a composed run. |
| `/api/compute?kind=method&id=benchmark-revision` | A method definition, dependencies, pinned dataset, protocol and work budget. `kind=methods&offset=0` lists up to 20 append-ordered definitions. `kind=run&id=1` reads a composed run and `kind=replay&id=1` recomputes it in Gno. |
| `/api/transaction?hash=…` | Exact receipt lookup. A matching previously indexed receipt can be served when the RPC is unavailable. The response labels this as `saved-index`. A failed receipt carries `failure`, a plain reason mapped from the realm panic (for example a stale expected version, a taken ID, mixed units or division by zero), so the UI can suggest a fix. |

Discovery may lag production writes. A proof already indexed remains readable during an outage. A missing entry during catch-up is not proof of absence. Before the configured start height exists, index status is `waiting-for-start` and readiness stays unavailable.

HTTP concurrency defaults to 32 in-flight reads per process, configurable with `LIVINGGRAPH_READ_CONCURRENCY`. The shared RPC client admits at most 48 outstanding requests by default, configurable with `LIVINGGRAPH_RPC_CONCURRENCY`. Identical RPC reads share an outstanding request. Completed results are not cached by this mechanism. RPC read deadlines are six seconds. The decoded response caps are 256 KiB for small queries, 2 MiB for a receipt, and 16 MiB for full blocks and their results. Set `LIVINGGRAPH_RPC_BLOCK_MAX_BYTES` when a validated target chain requires larger blocks. If the limit is hit, the index holds its checkpoint instead of skipping a block. Empty blocks use batched metadata rather than full block bodies. Configure per-client limits at the edge and measure traffic and RPC saturation on production infrastructure.

## Publish and reproduce a composed method

`PublishDocumented(id, expected, values, unit, source, license)` records provenance atomically with a revision. Use `1` for dimensionless observations or declare an exact case-sensitive unit such as `thousand-jobs`. Source references accept `https://`, `ipfs://` or `doi:`. The chain stores labels without asserting the source or license is accurate. Existing `Publish` revisions keep an undocumented unit scoped to that dataset.

The `bounded-stack/1` program is a comma-separated sequence. `count`, `sum`, `mean` and `peak` read the method's pinned integer-series revision. `n:<integer>` pushes a dimensionless constant and `@<method-id>` calls a previously published method. Binary operations are `+`, `-`, `*`, `/`, `min` and `max`. Addition, subtraction, min and max require equal units. Multiplication requires a dimensionless operand, and division accepts a dimensionless denominator or matching units. There is no implicit unit conversion. The result is a signed value in thousandths, with division truncated toward zero. Publication checks stack shape, units, arithmetic and input availability. Limits are 24 instructions per method, 96 expanded instructions, four dependency levels, and ±1,000,000,000 for intermediate milli-values. Backward-only references prevent dependency cycles at publication.

The web app's **Contribute** signs compute `Publish` (Compose a method), `Fork` and `Record` in Adena, with a browser preview of the result. Gnoweb Actions and `gnokey maketx call` work too. These composed calls from the [BLS story](DEMO.md) show the language at work:

| Owner | Function and arguments | Expected result |
| --- | --- | --- |
| Method author | `Publish(jobs-added-2025, us-payrolls-2025, 1, sum)` | Jobs added in 2025, pinned to the first print |
| Method author | `Publish(benchmark-revision, us-payrolls-2025, 2, sum,@jobs-added-2025,-)` | What the revision removed, combining v1 and v2 |
| Method author | `Record(benchmark-revision)` | `-403.000` thousand jobs |
| Challenger | `Publish(earnings-spread, us-hourly-earnings-mar-2025, 2, x:iqr)` | A program that calls an operator written in Gno |

Save the composed receipt hash. Reproduce through `/api/compute` and download the proof. Verify either proof format offline with `node scripts/verify-run-proof.mjs <proof.json>`. Offline verification checks transaction-byte hash, input digests and arithmetic. It does not independently prove consensus inclusion or the truth, rights or units of published observations.

## Recovery and scale

Run a single scanner for a given SQLite file. The file belongs to one exact chain, realm set and starting height. The [hosted backend runbook](HOSTING.md) covers strict startup, archive preflight, metrics, live snapshot, offline recovery and rebuild.

Monitor checkpoint age, block lag, RPC errors, request latency and service saturation. The checked-in rehearsal proves correctness and recovery under a disposable workload. Multi-region service, sustained production load, independent inclusion verification, arbitrary compatible module dispatch and richer data types require their own test and deployment work. The program rejects incompatible declared units. It cannot establish whether an input was measured correctly or labelled truthfully.

[Gno JSON-RPC documentation](https://docs.gno.land/resources/rpc-endpoints/) · [Node SQLite](https://nodejs.org/download/release/v22.13.0/docs/api/sqlite.html)
