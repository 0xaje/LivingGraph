# LivingGraph

Follow a result to the independently owned datasets and methods that produced it. LivingGraph is an executable knowledge atlas built on Gno.land. See [the product specification](docs/PRODUCT.md), [the architecture](docs/ARCHITECTURE.md), [current status](STATUS.md) and [the roadmap](docs/ROADMAP.md).

The realms are deployed and the full demonstration is recorded on the Onyx testnet, including signatures from the real Adena extension. The public site is https://livinggraph.vercel.app. See the [evidence](evidence/README.md). The product frontend is the Next.js app in `web/`. The original static explorer in `app/public` remains for the signed local proof and parity with native Gnoweb.

**Demo video (1:48):** https://youtu.be/M3wEK-LuiBs

## Judge in five minutes

1. Open https://livinggraph.vercel.app. No wallet is needed to read anything.
2. Open the featured record and press **Replay in Gno**. The realm recomputes the result from the revision it pinned and says whether it matches.
3. Press **Reproduce in browser** for the same arithmetic in your browser, then **Download proof** and drop the file into the verifier on [the evidence page](https://livinggraph.vercel.app/evidence#verify). Nothing is uploaded.
4. On a record whose data was revised later, read **Since this run**: what the same immutable method gives on the latest revision, read live without recording. The embeddable badge carries the same line.
5. Open [the developers page](https://livinggraph.vercel.app/developers#operators) for the operator registry, the drift reads and the APIs.

To see the full story with official data on your own machine, run `node scripts/dev-chain.mjs` (below). It republishes the U.S. Bureau of Labor Statistics 2025 benchmark revision of payroll employment ([extract and provenance](examples/data/bls-ces-benchmark-2025.json)) through three separate accounts, a living report realm and an operator written in Gno, then checks every recorded result, replay and drift against the extract.

## Why a chain

- **Revisions cannot be rewritten.** A correction appends a revision signed by the dataset's owner. Earlier revisions stay readable at the same address, so a figure can always be traced to the exact numbers it read. A database administrator could edit them; here nobody can, including us.
- **The replay does not depend on us.** Results are recomputed by Gno code anyone can read, executed by the chain, not by the LivingGraph servers. The read service and website are conveniences. Gnoweb and gnokey reach the same records without them.
- **Other programs can build on a record.** A realm can cite a result, record runs in its own name, or register an operator that becomes part of the method language, all with authority taken from the immediate caller. `chain/contrib/report` and `chain/contrib/iqr` are two such realms.
- **Authorship is a signature.** Who published the data, who wrote the method and who challenged it are accounts, not form fields.

What the chain does not do: it does not prove that the observations were measured well, or that a statistic is the right one to use. See [the methodology](https://livinggraph.vercel.app/methodology).

## Run the read service and original explorer

You need Node.js 22.13 or newer plus the pinned [Gno v1.8.1](https://github.com/gnolang/gno/releases/tag/v1.8.1) tools. The Gno source checkout supplies standard libraries when the binary is built from source. Set GNOROOT to that checkout in this configuration.

From the repository root, run the Gno devnet and the web service in separate terminals.

```sh
gnodev local -no-watch ./chain/dataset ./chain/model ./chain/compute ./chain/contrib/iqr ./chain/contrib/report
npm start
```

Open the [browser explorer](http://127.0.0.1:4173) and the [local Gnoweb](http://127.0.0.1:8888). The explorer uses the dev network by default. See [.env.example](.env.example) for supported environment values and [the demo](docs/DEMO.md) for the real transaction sequence. Set variables in the shell or run Node with its --env-file option.

The original explorer opens a connected execution trail from recorded Gno results, with a Contribute panel for the classic dataset, model and run calls. The web app below is the product frontend and supports every action, including composed methods. Gnoweb and gnokey remain available for native writes and package deployment. See [wallet signing](docs/WALLET.md).

## Run the web app

The product frontend in `web/` is a Next.js 16 app that reads the chain through the read service and never holds a key. See [ADR 0004](docs/adr/0004-next-frontend.md).

Start a persistent development chain seeded with the reference story (three core realms and two contributor realms, official BLS data, three disposable signers, read service and evidence index on port 4174), then the app on port 3000. The script fails if any recorded result, replay or drift differs from the values computed from the extract.

```sh
GNO_BIN=/path/to/gno/binaries LIVINGGRAPH_DEV_APP_PORT=4174 node scripts/dev-chain.mjs
cd web && npm ci && npm run dev
```

Set `LIVINGGRAPH_API_URL=http://127.0.0.1:4174` and `LIVINGGRAPH_PUBLIC_URL=http://localhost:3000` in `web/.env.local`. Everything on chain `dev` is labelled development data and is discarded when the script stops.

## Verify

```sh
gno test -v ./chain/dataset ./chain/model ./chain/compute ./chain/contrib/iqr ./chain/contrib/report
npm test
npm run check
npm --prefix web test
npm --prefix web run typecheck
npm --prefix web run build
LIVINGGRAPH_BROWSER_EXECUTABLE=/path/to/chrome node web/scripts/ui-sweep.mjs http://localhost:3000
```

The web tests cover the browser arithmetic port, wallet actions, contribution validation and previews, comparison verdicts and the in-browser proof verifier against real proofs. The UI sweep loads every route at 360, 768 and 1440 px in both themes with reduced motion, and fails on sideways scrolling, clipped content, page errors or axe WCAG 2.2 AA violations. It needs the development chain and app running.

The Gno tests cover immutable versioning, integer and decimal series, input identifiers, cross-realm computation, series instructions, realm operators and realm runners, drift, fork lineage and historical reproduction. Filetests check the refusals that cross a realm boundary. The local signed proof covers unauthorized and stale mutations, a data-bound rejection, native Gnoweb rendering and the browser read API. Read adapter tests exercise the query decoder and network guard. Shared deployment and artifact evidence are recorded in [the evidence directory](evidence/README.md). For configuration and signers, see [credential requirements](docs/CREDENTIALS.md) and the [mainnet runbook](docs/MAINNET.md). On Windows, `scripts/release.ps1` checks a network and sends simulated, priced and confirmed uploads and calls with gnokey.

## Run the signed integration proof

Run `node scripts/local-proof.mjs` from the repository root with Gno tools on PATH
or set GNO_BIN to their directory. It starts an empty isolated devnet, signs three package uploads, and verifies the app with disposable signing
accounts and a web service on loopback. To include a Chromium browser test, run
`npm ci` and set LIVINGGRAPH_BROWSER_EXECUTABLE to the browser executable. The
optional LIVINGGRAPH_SCREENSHOT_DIR names an existing directory for captures.
If the default proof ports are in use, choose three unused loopback ports with
`LIVINGGRAPH_PROOF_RPC_PORT`, `LIVINGGRAPH_PROOF_GNOWEB_PORT`, and `LIVINGGRAPH_PROOF_APP_PORT`.

Set `LIVINGGRAPH_BACKEND_LOAD=1` before the local proof command to run the loopback load profiles and the 100,000-event synthetic index benchmark. Optionally set `LIVINGGRAPH_LOAD_REPORT` to a local path for the timing JSON. The harness uses only the disposable Gno service and local synthetic data. The resulting timings do not cover a hosted RPC, public internet traffic, or production hardware.

## Read collection pages and immutable revisions

Start with `GET /api/collection?kind=run`. The other kinds are `dataset` and `model`. The response includes `chain`, `realm`, `observedHeight`, `ceiling`, `items`, and `nextOffset`. Each page has at most 20 items. When `nextOffset` is present, pass it as `offset` along with the original `ceiling`, for example `/api/collection?kind=run&offset=20&ceiling=123`. The ceiling fixes collection membership and run ordering across appends. `observedHeight` is the node height seen before the read. Dataset rows can show a newer `latest` revision on later requests.

Use `/api/revision` with the exact version or `/api/replay` with the recorded run ID to read or reproduce an immutable result. Custom realm queries on the local RPC returned newer state for an old block request, so the API does not expose a general as-of-block view. `/api/graph` remains the first-page overview.

Enable the compute realm and persistent index for composed methods, discovery, dataset manifests, portable proof, readiness and recovery. See the [backend API and operator guide](docs/BACKEND.md).

For a long-running host, follow the [hosted backend runbook](docs/HOSTING.md). CI publishes commit-linked verification evidence from the signed hosted rehearsal. The [OpenAPI contract](docs/openapi.json) and `examples/inspect-run.mjs` are available for integrations.
