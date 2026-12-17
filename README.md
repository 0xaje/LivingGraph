<p align="center">
  <img src="docs/media/banner.png" alt="LivingGraph: the data changed, the answer remembers" width="100%">
</p>

<p align="center">
  <a href="https://livinggraph.vercel.app"><img alt="Live app" src="https://img.shields.io/badge/live%20app-livinggraph.vercel.app-A594FF?style=flat-square"></a>
  <a href="https://youtu.be/M3wEK-LuiBs"><img alt="Demo video" src="https://img.shields.io/badge/demo%20video-1%3A48-F2B55A?style=flat-square"></a>
  <a href="https://gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/compute"><img alt="Live on Gno mainnet" src="https://img.shields.io/badge/live%20on-Gno.land%20mainnet-6FE3B8?style=flat-square"></a>
  <a href="evidence/README.md#december-17-2026-public-mainnet-read-check"><img alt="Mainnet evidence" src="https://img.shields.io/badge/mainnet%20evidence-8%20verified%20proofs-15131C?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-15131C?style=flat-square"></a>
</p>

<p align="center">
  <b><a href="https://livinggraph.vercel.app">Try it</a></b> (no wallet needed) ·
  <b><a href="https://youtu.be/M3wEK-LuiBs">Watch the demo</a></b> ·
  <b><a href="#judge-in-five-minutes">Judge in five minutes</a></b> ·
  <b><a href="evidence/README.md#december-17-2026-public-mainnet-read-check">Mainnet evidence</a></b> ·
  <b><a href="docs/ARCHITECTURE.md">Architecture</a></b>
</p>

<p align="center">
  <a href="https://youtu.be/M3wEK-LuiBs"><img src="docs/media/video.jpg" alt="Watch the LivingGraph demo on YouTube (1:48)" width="88%"></a>
  <br><sub>The demo was recorded on the Onyx testnet using official BLS data. The same walkthrough is available on mainnet.</sub>
</p>

---

**LivingGraph is an executable knowledge atlas on Gno.land.** Every result is a record tied to the exact dataset revision and the exact method that produced it. The chain keeps the record, replays the arithmetic on request, and tells you when the data underneath a result has since been corrected.

The [public app](https://livinggraph.vercel.app) reads from **Gno mainnet (`gnoland-1`)**. Start with the [2025 jobs-added record](https://livinggraph.vercel.app/cr/gnoland-1/1) to see how the same calculation went from 584,000 to 181,000 jobs after BLS revised the source data. Reading, replay and proof downloads require no wallet.

Built for the [Gnome Tavern hackathon](https://dorahacks.io/hackathon/gnome-tavern/detail) by [@_gnoland](https://x.com/_gnoland), hosted on DoraHacks.

## Contents

- [The problem](#the-problem)
- [The solution](#the-solution)
- [See it working](#see-it-working)
- [Why Gno.land](#why-gnoland)
- [How it works](#how-it-works)
- [Live on Gno mainnet](#live-on-gno-mainnet)
- [Judge in five minutes](#judge-in-five-minutes)
- [Engineering and quality](#engineering-and-quality)
- [What's next](#whats-next)
- [For developers](#for-developers)
- [License](#license)

## The problem

On **February 11, 2026**, the U.S. Bureau of Labor Statistics published its annual benchmark revision. Payroll growth for 2025, first published as **584,000 jobs**, became **181,000**. That is 403,000 fewer jobs than first reported.

Every brief, slide, dashboard and article that quoted the first number was now wrong, and nothing told them:

- **Spreadsheets overwrite.** The old figure is gone, and so is the evidence of what a decision was based on.
- **Notebooks drift.** Rerun the same notebook next year and it quietly reads different data.
- **Citations go stale.** A number in a report has no link back to the data and method that made it, and no way to know the data moved.

Official statistics are revised all the time: employment, inflation, GDP, health data, climate records. The problem is not that data changes. It is that **results forget where they came from.**

Somewhere today a budget, a policy or a headline rests on a figure that has already been corrected, and the people relying on it have no way to know. LivingGraph exists so that the figure can tell them.

## The solution

LivingGraph turns every result into a **record with a receipt**:

| | What it means |
|---|---|
| **Pinned inputs** | A result names the exact dataset revision it read. A correction never overwrites a revision; it appends a new one signed by the dataset's owner. |
| **Immutable methods** | The method is code with a fixed identity. Changing it means publishing a new version or a fork, with a link to its parent. |
| **Replay in Gno** | Press one button and the realm recomputes the result from its pinned inputs and says whether it matches. The chain does the arithmetic, not our servers. |
| **Drift** | A record whose data was corrected later shows what the same, unchanged method gives on the latest revision: *"Recorded 584.000 on v1. On the latest revision, v2, jobs-added-2025 gives 181.000 (−403.000). The method did not change; the data did."* |
| **Composition** | Other realms build on records. A report realm cites a result and notices the correction by itself. A challenger adds `iqr`, an operator written in Gno, that becomes part of the method language. |
| **Downloadable proof** | Verify transaction and input details in your browser. Built-in arithmetic can be recomputed offline. Results that use a contributed realm operator such as `x:iqr` rely on Gno replay for the arithmetic. |
| **Open to contribute** | Reading needs no wallet. Publishing data, writing a method, forking one or recording a run takes five steps: Choose, Prepare, Review, Sign, Receipt. Review shows exactly what Adena will sign. |

## See it working

These screenshots illustrate the original Onyx walkthrough. The [mainnet walkthrough](#judge-in-five-minutes) opens the current records.

<table>
  <tr>
    <td width="50%"><img src="docs/media/home.jpg" alt="Home page with the featured record"><br><b>Every number is a record.</b> The featured result, 48.666 thousand jobs a month, with its pinned revision and a replay seal.</td>
    <td width="50%"><img src="docs/media/replay.jpg" alt="Replay in Gno panel showing a match"><br><b>Replay in Gno.</b> The realm recomputed the run from the revision it pinned: <code>48.666 · matches the record</code>.</td>
  </tr>
  <tr>
    <td><img src="docs/media/drift.jpg" alt="Since this run: drift after the revision"><br><b>Drift.</b> 584.000 on v1, 181.000 on v2. The method did not change; the data did.</td>
    <td><img src="docs/media/report.jpg" alt="The report realm rendered by Gnoweb"><br><b>A living report, rendered by the chain.</b> Written in Gno by the method author. It notices the correction every time it renders.</td>
  </tr>
  <tr>
    <td><img src="docs/media/operator.jpg" alt="A composed program calling the x:iqr operator"><br><b>An operator written in Gno.</b> The challenger's <code>x:iqr</code> runs inside a composed method and is replayed on chain.</td>
    <td><img src="docs/media/proof.jpg" alt="Offline proof verifier with five passing checks"><br><b>Offline proof.</b> A downloaded proof checked in the browser: schema, transaction hash, event, input digest and recalculation.</td>
  </tr>
</table>

<p align="center">
  <img src="docs/media/badge.png" alt="Embeddable badge: Reproducible, payrolls-mean v1, 48.666, data revised, v2 gives 15.083" width="560">
  <br><sub>The embeddable badge. A citation on any website that says when its data moved.</sub>
</p>

## Why Gno.land

LivingGraph needs four things at once: history nobody can rewrite, arithmetic anyone can rerun, methods anyone can read, and programs that can build on each other's results. A database gives you none of them without trusting whoever runs it. Gno.land gives all four as properties of the platform.

- **The method is readable code, on chain.** Gno is an interpreted version of Go, and the chain stores and executes the source itself. A LivingGraph method is not a description of a calculation; it is Gno code anyone can open in [Gnoweb](https://gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/compute$source) and read like ordinary Go. On chains that deploy bytecode, checking what a contract computes needs a separate source-verification service.
- **State lives where the code lives.** Realms are stateful programs. Datasets, revisions, methods and runs are realm state, so there is no separate database that someone could quietly edit, and no server that has to stay up for a record to exist.
- **Replay is deterministic.** Every node executes the same Gno code over the same pinned revision and reaches the same answer. "Replay in Gno" asks the chain itself, through the same public RPC anyone can use.
- **Gnoweb renders realms natively.** Every realm has a `Render` function, so records are readable at a plain URL without our website. The author's [report realm](https://gno.land/r/g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l/report) is a living document: Gnoweb renders it, it replays its citation and it reports the correction, with no frontend involved.
- **Composition with caller authority.** Realms call each other directly. LivingGraph authorizes protected writes from the immediate caller, so a contributor realm can record runs and register operators in its own name, and a write can never borrow someone else's authority.
- **Authorship is a signature.** The data steward, the method author and the challenger are separate accounts. Who did what is part of the record, not a field someone typed.

What the chain does **not** claim: it cannot prove that the observations were measured well, or that a statistic is the right one to use. It proves which data and which method produced a number, and that the number is reproducible. See [the methodology](https://livinggraph.vercel.app/methodology).

| | Spreadsheet or database | LivingGraph on Gno.land |
|---|---|---|
| A correction | Overwrites the old figure | Appends a signed revision; the first print stays readable |
| Who computed a result | Whoever ran it, unverifiable | Recomputed by the chain on request |
| The method | A formula or script that may change | Immutable Gno code, readable in Gnoweb |
| Knowing a citation is stale | Nobody tells you | Drift is read live from the latest revision |
| Building on a result | Copy and paste | Another realm cites, records or extends it |

## How it works

<p align="center"><img src="docs/media/diagram-story.png" alt="Three accounts and five realms: the data steward publishes to the dataset realm, the method author records runs and cites them in the report realm, the challenger registers the iqr operator; model and compute replay every record" width="100%"></p>

<p align="center"><img src="docs/media/diagram-architecture.png" alt="Architecture: readers use the web app on Vercel and the read service on Render, or Gnoweb and gnokey directly; contributors sign in Adena; everything reads from and writes to the Gno.land RPC node and the five realms on Onyx" width="100%"></p>

The diagram shows the original Onyx setup. The public read service now uses the mainnet deployment listed below.

The website and read service are conveniences. Gnoweb and `gnokey` reach every record directly. The browser never holds a key, and the server never signs anything. See [the architecture](docs/ARCHITECTURE.md) and the [decision records](docs/adr).

## Live on Gno mainnet

The mainnet release uses official BLS data, three signing accounts, and five live realms. It recorded 24 confirmed transactions from block 2,327,860 through block 2,344,552. [Release status](STATUS.md) · [Mainnet verification](evidence/README.md#december-17-2026-public-mainnet-read-check)

The [deployment manifest](evidence/deployment.json) lists all 24 verified mainnet transaction hashes and block heights under `mainnet.transactions`, in release order.

| Realm | Account | What it does |
|---|---|---|
| [`dataset`](https://gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/dataset) | Data steward | Immutable dataset revisions with sources, licences and digests |
| [`model`](https://gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/model) | Data steward | Classic methods, runs, forks and replay |
| [`compute`](https://gno.land/r/g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e/compute) | Data steward | Composed methods in a bounded stack language, realm operators, drift |
| [`report`](https://gno.land/r/g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l/report) | Method author | A living report that cites a run and notices corrections |
| [`iqr`](https://gno.land/r/g1pg7xltgmunfhyk9vlur4jzmr6yjw80rt3erys5/iqr) | Challenger | An interquartile-range operator, written in Gno |

The release checks matched all eight results against the BLS extract and verified their downloadable proofs.

| Record | Method | Result |
|---|---|---|
| [Run 1](https://livinggraph.vercel.app/r/gnoland-1/1) | Mean monthly payroll change, as first published (v1) | 48.666 thousand jobs |
| [Run 2](https://livinggraph.vercel.app/r/gnoland-1/2) | The same method on the revision (v2) | 15.083 thousand jobs |
| [Run 3](https://livinggraph.vercel.app/r/gnoland-1/3) | A fork: best month of 2025 (v2) | 108.000 thousand jobs |
| [Composed run 1](https://livinggraph.vercel.app/cr/gnoland-1/1) | Jobs added in 2025, cited by the living report (v1) | 584.000 thousand jobs, revised to 181.000 on v2 |
| [Composed run 2](https://livinggraph.vercel.app/cr/gnoland-1/2) | Median hourly earnings across ten supersectors, as first published (v1) | 37.155 USD/hour |
| [Composed run 3](https://livinggraph.vercel.app/cr/gnoland-1/3) | Benchmark revision: jobs added on v2 minus the v1 run it depends on | −403.000 thousand jobs |
| [Composed run 4](https://livinggraph.vercel.app/cr/gnoland-1/4) | Earnings spread with the Gno operator `x:iqr` (v2) | 11.170 USD/hour |
| [Composed run 5](https://livinggraph.vercel.app/cr/gnoland-1/5) | Payroll trend across 2025 (v2) | −2.541 thousand jobs per month |

Each record's proof contains the mainnet transaction hash and block height. [Download the benchmark revision proof](https://livinggraph.vercel.app/api/run-proof?kind=compute-run&id=3&download=1) · [BLS data and provenance](examples/data/bls-ces-benchmark-2025.json)

The earlier Onyx deployment is documented in the [testnet evidence](evidence/README.md#version-2-on-onyx--2026-12-14) and [deployment manifest](evidence/deployment.json).

## Judge in five minutes

1. Open https://livinggraph.vercel.app. No wallet is needed to read anything.
2. Open the [original monthly payroll result](https://livinggraph.vercel.app/r/gnoland-1/1) and press **Replay in Gno**. The realm recomputes the result from the revision it pinned and says whether it matches.
3. Press **Reproduce in browser**, then **Download proof** and drop the file into the [local verifier on the evidence page](https://livinggraph.vercel.app/evidence#verify). You can also [download the original payroll proof directly](https://livinggraph.vercel.app/api/run-proof?kind=run&id=1&download=1).
4. Open the [original jobs-added record](https://livinggraph.vercel.app/cr/gnoland-1/1) and read **Since this run** to see the same method give 181,000 on the revised data. The [benchmark revision record](https://livinggraph.vercel.app/cr/gnoland-1/3) shows the full difference of 403,000 jobs.
5. Open [the report realm in Gnoweb](https://gno.land/r/g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l/report): a page rendered by the chain that noticed the correction on its own.
6. Open [composed run 4](https://livinggraph.vercel.app/cr/gnoland-1/4) for the Gno operator inside a program, and [the developers page](https://livinggraph.vercel.app/developers#operators) for the operator registry, the drift reads and the APIs.

To run the whole story on your own machine, run `node scripts/dev-chain.mjs` (see [For developers](#for-developers)). It republishes the BLS revision through three separate accounts, a living report realm and an operator written in Gno, then checks every recorded result, replay and drift against the extract.

## Engineering and quality

- **Realms.** Five Gno packages with unit tests and filetests for the refusals that cross a realm boundary: immutable versions, bounded inputs, paging and graph traversal, three-decimal fixed-point arithmetic, and units checked by the realm. Protected writes are authorized from the immediate caller, and no shared writable state crosses a realm boundary.
- **Reproducibility.** Each record keeps the chain, realm, method identity, resolved dataset revision, input schema and arithmetic semantics. The browser verifier ports the same arithmetic and checks it against the chain.
- **Read service.** Indexes realm events from the chain, serves bounded pages, receipts, replays and portable proofs, and is described by an [OpenAPI contract](docs/openapi.json).
- **Frontend.** Next.js, keyboard and touch usable, light and dark themes, checked against WCAG 2.2 AA at 360, 768 and 1440 px by an automated sweep. Every status shown in the UI comes from the chain, and development data is labelled.
- **Security.** No keys on the server or in the browser, reading never opens a wallet, and a missing receipt never triggers a second signature. See [SECURITY.md](SECURITY.md).
- **Evidence.** The [release checks](evidence/README.md#december-17-2026-public-mainnet-read-check) document mainnet verification. Downloadable proofs identify each recorded result's transaction.

Built with Gno, the Adena wallet, Node.js, Next.js, Vercel and Render. The [mainnet release runbook](docs/MAINNET.md) records the Gno v1.9.0 signing tool.

## What's next

- **Publisher pilot.** After judging, the planned paid pilot will test whether a research team will pay LivingGraph to track one published figure through its next data release. Public records, replay and proofs stay free.
- **Revision alerts and team workflows.** Repeat demand from publishers will help decide what to build first, from revision alerts to team review and managed workspaces.
- **More data and methods.** Timestamped series, tables, percentiles, regression, each with Gno tests, a browser port and offline verification.
- **A developer kit.** A published SDK and a Gno realm template, so anyone can add a method realm without changes to LivingGraph.

The full plan is in [the roadmap](docs/ROADMAP.md). Current status: [STATUS.md](STATUS.md). Changes: [CHANGELOG.md](CHANGELOG.md). Product specification: [docs/PRODUCT.md](docs/PRODUCT.md).

## For developers

The product is the Next.js app in `web/`. The read service also serves a lightweight explorer from `app/public`, used for local work and the signed integration proof.

### Run the read service and lightweight explorer

You need Node.js 22.13 or newer plus the pinned [Gno v1.8.1](https://github.com/gnolang/gno/releases/tag/v1.8.1) tools. The Gno source checkout supplies standard libraries when the binary is built from source. Set GNOROOT to that checkout in this configuration.

From the repository root, run the Gno devnet and the web service in separate terminals.

```sh
gnodev local -no-watch ./chain/dataset ./chain/model ./chain/compute ./chain/contrib/iqr ./chain/contrib/report
npm start
```

Open the [browser explorer](http://127.0.0.1:4173) and the [local Gnoweb](http://127.0.0.1:8888). The explorer uses the dev network by default. See [.env.example](.env.example) for supported environment values and [the demo](docs/DEMO.md) for the real transaction sequence. Set variables in the shell or run Node with its --env-file option.

The lightweight explorer opens a connected execution trail from recorded Gno results, with a Contribute panel for the classic dataset, model and run calls. The web app below is the product frontend and supports every action, including composed methods. Gnoweb and gnokey remain available for native writes and package deployment. See [wallet signing](docs/WALLET.md).

### Run the web app

The product frontend in `web/` is a Next.js 16 app that reads the chain through the read service and never holds a key. See [ADR 0004](docs/adr/0004-next-frontend.md).

Start a persistent development chain seeded with the reference story (three core realms and two contributor realms, official BLS data, three disposable signers, read service and evidence index on port 4174), then the app on port 3000. The script fails if any recorded result, replay or drift differs from the values computed from the extract.

```sh
GNO_BIN=/path/to/gno/binaries LIVINGGRAPH_DEV_APP_PORT=4174 node scripts/dev-chain.mjs
cd web && npm ci && npm run dev
```

Set `LIVINGGRAPH_API_URL=http://127.0.0.1:4174` and `LIVINGGRAPH_PUBLIC_URL=http://localhost:3000` in `web/.env.local`. Everything on chain `dev` is labelled development data and is discarded when the script stops.

### Verify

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

### Run the signed integration proof

Run `node scripts/local-proof.mjs` from the repository root with Gno tools on PATH
or set GNO_BIN to their directory. It starts an empty isolated devnet, signs three package uploads, and verifies the app with disposable signing
accounts and a web service on loopback. To include a Chromium browser test, run
`npm ci` and set LIVINGGRAPH_BROWSER_EXECUTABLE to the browser executable. The
optional LIVINGGRAPH_SCREENSHOT_DIR names an existing directory for captures.
If the default proof ports are in use, choose three unused loopback ports with
`LIVINGGRAPH_PROOF_RPC_PORT`, `LIVINGGRAPH_PROOF_GNOWEB_PORT`, and `LIVINGGRAPH_PROOF_APP_PORT`.

Set `LIVINGGRAPH_BACKEND_LOAD=1` before the local proof command to run the loopback load profiles and the 100,000-event synthetic index benchmark. Optionally set `LIVINGGRAPH_LOAD_REPORT` to a local path for the timing JSON. The harness uses only the disposable Gno service and local synthetic data. The resulting timings do not cover a hosted RPC, public internet traffic, or production hardware.

### Read collection pages and immutable revisions

Start with `GET /api/collection?kind=run`. The other kinds are `dataset` and `model`. The response includes `chain`, `realm`, `observedHeight`, `ceiling`, `items`, and `nextOffset`. Each page has at most 20 items. When `nextOffset` is present, pass it as `offset` along with the original `ceiling`, for example `/api/collection?kind=run&offset=20&ceiling=123`. The ceiling fixes collection membership and run ordering across appends. `observedHeight` is the node height seen before the read. Dataset rows can show a newer `latest` revision on later requests.

Use `/api/revision` with the exact version or `/api/replay` with the recorded run ID to read or reproduce an immutable result. Custom realm queries on the local RPC returned newer state for an old block request, so the API does not expose a general as-of-block view. `/api/graph` remains the first-page overview.

Enable the compute realm and persistent index for composed methods, discovery, dataset manifests, portable proof, readiness and recovery. See the [backend API and operator guide](docs/BACKEND.md).

For a long-running host, follow the [hosted backend runbook](docs/HOSTING.md). CI publishes commit-linked verification evidence from the signed hosted rehearsal. The [OpenAPI contract](docs/openapi.json) and `examples/inspect-run.mjs` are available for integrations.

## License

LivingGraph is released under the [MIT License](LICENSE). The U.S. Bureau of Labor Statistics data extract is public domain. LivingGraph is not affiliated with or endorsed by the BLS or by Gno.land.
