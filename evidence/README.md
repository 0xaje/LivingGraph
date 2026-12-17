# Evidence

Every claim LivingGraph makes is backed here by the command that was run, the tool versions, the environment and what happened. Nothing is described as working unless it ran.

## What is live now

The BLS story runs on the Onyx testnet across five realms and three accounts, 24 confirmed transactions between blocks 1,857,227 and 1,857,572. Every recorded value, Gno replay and drift matches the official extract. See [Version 2 on Onyx](#version-2-on-onyx--2026-12-14) below and the hashes in [deployment.json](deployment.json) under `onyxV2`.

## December 16, 2026 mainnet preflight

- `scripts/release.ps1 check` used the three named Onyx keys and the official RPC. The synced `gnoland-1` node reported v1.9.0, exactly 50 GNOT per role, and no packages at the five intended paths. The staged plan digest was `D7F60D84A7A2F4CB1B78A02D8A75F512D9FFD064A608CF6903A4358A53A894B3`. All five staged Gno source files matched the live Onyx files byte for byte.
- On Windows with Node v26.14.0 and Gno v1.9.0 (`fc88fda`), all five realm suites, 40 Node tests, the signed disposable-chain proof with Chrome, and the PowerShell confirmation and journal regression test passed. The signed proof also exercised receipt lookup, browser signing with disposable keys, and index restore during an RPC outage.
- The Next.js type check, 20 web tests, and production build passed. The browser sweep checked 26 routes at three widths in both themes against the seeded BLS story. All 156 checks passed for expected HTTP status, horizontal overflow, browser errors and axe WCAG 2.2 AA.
- The 24-step `scripts/dev-chain.mjs` BLS rehearsal matched all recorded results, replays and drift. A separate `release.ps1 story -Network dev` rehearsal used three disposable signers and address-length namespaces. It confirmed 24 distinct receipts, and a second invocation resumed without sending anything. The release's measurements at the live mainnet rates of 1 ugnot per 1,000 gas and 100 ugnot per byte, with its gas margins, give 0.318009 GNOT in gas and 9.737300 GNOT in deposits. The estimates by signer are 6.917622 GNOT for the steward, 1.965717 for the author, and 1.171970 for the challenger. The mainnet inert policy can change execution costs, and the actual upload deposit is assessed at GPAS activation. The mainnet checks did not sign, broadcast, or install any packages.

## Executed on December 14, 2026

- Gno v1.8.1 source commit 296f29ac3a70e2110bdc84c0975aa43625b31132 on Windows. All five tests passed with `gno test -v ./chain/dataset ./chain/model`. The source-built CLI reports develop because the release version was not injected at build time.
- Two Node read-client tests passed. Application JavaScript parsed with `npm run check`.
- The isolated signed proof confirmed both package uploads and eight application transactions with two disposable contributors. It rejected a foreign publisher, a stale revision and an out-of-range observation. Historical v1 replay returned 20.000 after v2 was published. The latest v2 run returned 36.000 and its independent fork returned 48.000 on v2.
- The same chain powered native Gnoweb, the browser API and a real Chromium browser. The browser checks exercised graph selection, exact version reads, read-only Gno replay, independent browser replay, wrong-chain link rejection, model comparison, list search, mobile deep linking, theme switching and horizontal overflow.
- The public mainnet RPC reported gnoland-1 at height 2266571. The read-only preflight did not find readable source at the example LivingGraph paths. Mainnet package uploads, activation and wallet interactions are pending. The public Onyx RPC reported onyx-1. [Shared deployment manifest](deployment.json)

The [signed local receipts](local-proof.json) include local transaction hashes, events and observed graph results. They cannot be queried on a public explorer. Use the local-proof script to repeat the run against fresh state.

## Wallet and receipt verification · December 14, 2026

- Seven SDK and wallet adapter tests passed. In Chromium, the Adena provider fixture forwarded seven approved demo requests to two disposable gnokey signers on the real local chain. Wrong-network requests, rejection and an account change after review were exercised.
- The tracker displayed an actual failed commit and a confirmed execution, linked the execution event to the pinned run, and rechecked a shared receipt after reload. The local SDK also exercised an unknown transaction hash. [Wallet proof and receipts](wallet-proof.json)
- A read-only check verified a pre-existing receipt on gnoland-1 at block 2267008 against the SHA-256 hash of its raw transaction. The check sent no mainnet transactions. The actual extension approval and funded demo remain release gates.

## Interactive frontend · 2026-12-14

- Browser proof on Chromium 159.0.4402.55 used a fresh local Gno chain with two signed package deployments and real recorded runs.
- The landing trail read the latest mean of 36.000, replayed the earlier result of 20.000 in Gno, and compared 36.000 and 48.000 against revision v2. The observation panel retrieved the stored values for both revisions, and the earlier input link opened the explorer with revision v1 selected.
- The 23 browser checks covered the execution trail, graph and list, the pinned input explorer, dark mode and mobile overflow, wallet guards, and committed and failed transaction receipts. The seven Node tests passed.
- The local proof command remains `node scripts/local-proof.mjs`. Parallel scratch ports kept the existing user preview and its chain running during desktop verification.

## Backend release rehearsal · 2026-12-14

- On Windows with Node.js 26.14.0 and the source-built Gno v1.8.1 tools, five Gno tests, eight Node tests and the JavaScript syntax check passed. The run paging test continued past 20 records after another run had been appended.
- `node scripts/local-proof.mjs` passed on disposable `livinggraph-proof` using loopback ports 26943, 8943 and 4243. It signed both uploads, compared both deployed Gno files to the staged SHA-256 digests, and found the read APIs callable. The run collection stayed at run 1 when replaying an earlier page ceiling after runs 2 and 3 were appended. The `list` dataset's first immutable revision was readable. Previous revision replay returned 20.000, and receipt lookup distinguished confirmed, failed and missing hashes. Chromium 158.0.8127.109 passed the 23 browser checks with the local Adena adapter fixture.
- An earlier rehearsal received newer realm state from the local RPC when requesting an old block. Collection membership is capped by a realm-supplied ceiling rather than assuming historical block semantics. Historical replay still uses the immutable version stored in each run.
- `node scripts/mainnet-preflight.mjs livinggraph` read `gnoland-1` at block 2268829. The example namespace returned unavailable source and read routes for both realms. The actual owner namespace and funded signing flow remain unverified. No mainnet transactions were sent.

## Three-realm backend rehearsal · 2026-12-14

- On Windows with Node.js 26.14.0, Chromium 158.0.8127.109 and the source-built Gno v1.8.1 tools, eight Gno tests, ten Node tests, the syntax check and all 23 browser checks passed.
- `node scripts/local-proof.mjs` ran on isolated loopback ports 26948, 8948 and 4248. It uploaded dataset, model and compute, verified the deployed source hashes and callable read APIs, replayed **20.000** against revision 1, and independently reproduced the composed revision comparison at **16.000**. The signed path rejected invalid arithmetic, missing dependencies, excessive depth and a calculation mixing `mm` and `Cel`.
- Discovery returned paginated, committed contributions. The signed proof checked an immutable documented dataset manifest and both downloadable proof formats. The offline verifier rejected a changed observation. A stored proof and confirmed receipt remained readable after stopping the Gno node, and reopening the SQLite database retained the composed proof. A separate Node test checked that a changed upstream checkpoint cannot advance the index.
- Read-only public checks reached `gnoland-1` at height 2269279 and read historical block and transaction results for height 2267008. The three example `livinggraph` paths had no callable realms. These checks did not sign, deploy or broadcast.

## Backend load and defensive checks · 2026-12-14

- The signed `LIVINGGRAPH_BACKEND_LOAD=1 node scripts/local-proof.mjs` run used Windows, Node.js 26.14.0, npm 11.21.3, the source-built Gno v1.8.1 tools and isolated loopback ports 26956, 8956 and 4256. It completed 10,712 HTTP benchmark requests. The 15-second mixed segment completed 9,672 requests with 32.52 ms p95 and 58.75 ms p99. Separate corpus tests used 100,000 synthetic indexed events. Rare and missing prefix p95 fell from 85.41 and 86.59 ms to 1.56–4.66 and 1.70–1.79 ms across two local runs.
- Eight Gno tests, fifteen Node tests, `npm run check`, and the signed backend rehearsal passed. The HTTP overload fixture preserved health and normal recovery. Regression tests covered RPC response caps, coalescing, concurrency slot release, receipt integrity, invalid input and durable checkpoint behaviour. The local test stopped RPC and successfully served previously indexed proof and receipts.
- `npm audit --json` returned zero reported advisories. No frontend files changed. All load requests targeted the disposable loopback backend.

## Hosted backend rehearsal · 2026-12-14

- On Windows with Node.js 26.14.0 and the source-built Gno v1.8.1 toolchain, eight Gno tests, seventeen Node tests and `npm run check` passed. `LIVINGGRAPH_BACKEND_LOAD=1 node scripts/local-proof.mjs` used isolated loopback ports 26966, 8966 and 4266.
- Twenty successful local transactions exercised all three staged realms. The hosting preflight matched source and start-block evidence. The hosted process passed readiness, metrics and the runnable Compute proof example. Its live SQLite snapshot of checkpoint 40 restored successfully. With RPC stopped, the restarted hosted process returned the saved proof and receipt while readiness returned `503`.
- The local 15-second mixed load completed 10,135 requests at 31.79 ms p95, and the 100,000-event synthetic index check passed. The new CI artifact records the tested Git commit, tools and observed checks from the signed rehearsal. These are loopback results. Hosted provider capacity and mainnet behavior remain release checks.

## Next.js frontend · 2026-12-14

- Windows 11, Node.js 26.14.0, Next.js 16.5.1, source-built Gno v1.8.1 tools, Chrome 158.0.8127.109 (headless, fresh profile), axe-core 4.14.1.
- Against `node scripts/dev-chain.mjs` (chain `dev`, development data): `gno test -v ./chain/dataset ./chain/model ./chain/compute` passed 8 tests; `npm test` passed 32; `npm run check` passed; `npm --prefix web test` passed 17, including the in-browser proof verifier on a real classic proof (20.000) and composed proof (16.000) and rejection of a changed observation; `tsc --noEmit` and `next build` succeeded.
- `node web/scripts/ui-sweep.mjs` loaded 26 routes at 360, 768 and 1440 px in dark and light themes with reduced motion: 156 page checks, no sideways scrolling, clipped content, page errors or axe WCAG 2.2 AA violations. The first run found 61 problems (grid blowout on phones, contrast of tertiary, verified and fork text on tints, unfocusable scroll regions, a link with `aria-pressed`, and a counter hydration mismatch); all were fixed before the clean run.
- The Contribute flow was exercised with a stand-in `window.adena` on localhost only: one `DoContract` request per signature, the decline path, and a confirmed receipt for an existing run. No real Adena extension signature, hosted deployment or public-network transaction was made.
- After merging the hosted backend (`473ad37`) on a freshly seeded development chain: Gno tests passed for all three realms, `npm test` passed 36, `npm run check` passed, `npm --prefix web test` passed 19 (including the OpenAPI and proxy drift checks), `next build` succeeded, and the UI sweep passed 156 page checks with no problems.

## Onyx testnet deployment · 2026-12-14

- The three realms from commit `2aa73aa` were staged for the address namespace `g1ejfrgs5k3c6375jzz7laynqcajr3r495g9wmzj` with `node scripts/stage-realms.mjs` and uploaded to `onyx-1` with `gnokey maketx addpkg` (Gno v1.8.1 source build; the Onyx node reports `v1.0.0-rc.0`). A dry run of the dataset upload simulated cleanly first.
- Dataset confirmed at block 1,852,586, model at 1,852,629 and compute at 1,852,646, all `success:true`. Hashes, gas and source digests are in [the deployment manifest](deployment.json). The three uploads cost about 5 test GNOT in fees and storage deposits.
- `scripts/check-hosting.mjs --staged` against `https://rpc.onyx.testnets.gno.land:443` at height 1,852,656 found all three realms callable and each deployed Gno file byte-identical to the staged source. Native Gnoweb rendered the dataset realm at `https://onyx.testnets.gno.land`.
- The hosted read service (`scripts/start-hosted.mjs`) indexed from block 1,852,586, and a production build of the web app served every page against it with the network labelled "Onyx testnet". No datasets, methods or runs have been recorded on Onyx yet, and the site says so.

## Onyx testnet contributions · 2026-12-14

- From the deployer wallet, 11 gnokey calls (blocks 1,852,940 to 1,852,951) published `rainfall` v1 and v2 and `temperature-c`, created `rainfall-mean` and `temperature-mean`, recorded runs 1 to 3, published `initial-mean`, composed `change-in-mean` and recorded composed run 1.
- From a second account (`g17h5z8tts285f9q8j5v2n8n05y9kz8w4w2ewpzk`), the web app signed through the **real Adena extension** in Chrome: the fork `rainfall-peak` at block 1,853,001 and run 4 at 1,853,112. The receipt step confirmed both by exact hash. This was the first real Adena signature through the app; it exposed a Contribute navigation bug, fixed in `5bee01b`. Both accounts derive from one wallet, so they are distinct on-chain identities with one owner.
- Realm replays on Onyx all matched: runs 1 to 4 returned 20.000, 36.000, 5.000 and 48.000, and composed run 1 returned 16.000. All five downloaded proofs passed `node scripts/verify-run-proof.mjs` and the web app's in-browser verifier. The hosted index was current with zero lag, and discovery returned the second account's fork and run with their blocks and hashes.
- Every page of the production web app returned 200 against Onyx. Compare reported "Same revision (v2), different method: +12.000 from the method alone." for runs 2 and 4. Hashes for all 13 transactions are in [the deployment manifest](deployment.json).
- A UI sweep of 15 routes against Onyx (360, 768 and 1440 px, both themes, `node web/scripts/ui-sweep.mjs http://localhost:3001`, Chrome, Windows 11) first found horizontal overflow at 360 px. The cause was the full address-namespaced realm path in page eyebrows, which the short dev-chain paths had never triggered. After the eyebrow was allowed to wrap, the sweep reported 90 page checks and 0 problems.

## Mainnet preparation · 2026-12-14

- `& .\scripts\release.ps1 check -Network mainnet` (Windows PowerShell 5.1, gnokey from Gno v1.8.1 source) is read-only. It reported `gnoland-1` (node `v1.0.0-rc.0`, block ≈2,278,587), a gas price of 1ugnot per 1000 gas, a zero balance for the deployer `g1ejfrgs5k3c6375jzz7laynqcajr3r495g9wmzj`, and no LivingGraph realms deployed. `node scripts/mainnet-preflight.mjs g1ejfrgs5k3c6375jzz7laynqcajr3r495g9wmzj` agreed. The same check against Onyx showed all three realms deployed.
- `node scripts/stage-realms.mjs g1ejfrgs5k3c6375jzz7laynqcajr3r495g9wmzj .local/stage-mainnet` produced files identical to the stage verified on Onyx (SHA-256 `569055f8…`, `a01824f1…`, `2094aad1…`).
- The signing path of `scripts/release.ps1` ran end to end on the local development chain with the public gnodev `test1` key and a throwaway password. Three uploads and three calls each ran a simulation, took their gas and fee from it, and confirmed. The uploads cost 1.52, 1.57 and 1.56 GNOT, almost all storage deposit, and the calls cost 0.10 to 0.27 GNOT. A wrong password was refused before signing. Nothing was sent to mainnet.

## Documentation audit · 2026-12-14

The repository documents were checked against the code, the web app's labels and the Onyx results. STATUS, DESIGN, WALLET, DEMO, BACKEND, CREDENTIALS, MAINNET, ARCHITECTURE, PRODUCT, the README and two ADR updates were corrected. The Evidence page now lists all 16 recorded Onyx transactions. The audit found no broken relative links. Verification on Windows 11:

- `gno test ./chain/dataset ./chain/model ./chain/compute` (Gno v1.8.1 source build): ok, ok, ok.
- `npm test` (Node 26.14.0): 36 of 36 passed. `npm run check` passed.
- `npm --prefix web test`: 19 of 19 passed. Type check clean. `next build` compiled.
- `node web/scripts/ui-sweep.mjs` (Chrome, axe-core 4.14.1): 156 page checks with 0 problems on the local development chain, and 96 with 0 problems against Onyx.

## Index rebuild speed · 2026-12-14

Measured from a home connection on Windows 11 with Node 26.14.0, rebuilding the Onyx index from an empty file at start height 1,852,586. Each RPC request took 0.7 to 1.0 s. Before the change, the index scanned 12 blocks per 5-second timer tick, about 134 blocks a minute. With continuous scanning while behind, 19-block windows and no redundant status requests, it reached the head (1,854,622, 2,036 blocks) in 366 s with `state: current`. Afterwards, run proofs 1 to 4 and discovery for the second account answered from the rebuilt index. `npm test` passed 37 of 37.

## Public hosting · 2026-12-14

Both services are on free plans with no card. The read service runs from `render.yaml` at commit `30f85fe` as `livinggraph-read` on Render's free plan: https://livinggraph-read.onrender.com, chain `onyx-1`, start height 1,852,586. The web app runs from `web/` on Vercel's Hobby plan as project `livinggraph`: https://livinggraph.vercel.app, with `LIVINGGRAPH_API_URL` set to the Render URL and `LIVINGGRAPH_PUBLIC_URL` set to the Vercel origin. An UptimeRobot free monitor requests `/healthz` every 5 minutes.

Checked from Windows 11 with PowerShell `Invoke-WebRequest` and the desktop app's built-in browser:

- `/healthz` 200, `/readyz` 200 `ready` with index `current` and lag 0 (indexed through 1,855,105), `/metrics` 404 without the token.
- Every web route answered 200: home, records, atlas, compare, receipts, status, developers, methodology, security, about, workspace, privacy, record pages for runs 1 and 4, composed run 1, the `rainfall` dataset and revision 2, both models, both composed methods, the second account's profile, a transaction receipt and the embed. An unknown path answered 404.
- Run 4 replayed in Gno from the live page: "48.000 · matches the record", with no console errors. `/api/replay?id=4` returned `matches: true`.
- `/api/run-proof?id=4` from the live site (2,294 bytes) verified offline with `scripts/verify-run-proof.mjs`: run 4, 48,000 milli, hash `1750A01D…`.
- Share metadata points to `https://livinggraph.vercel.app`, with no `localhost` references.
- Single requests while warm: read service 0.35 to 1.1 s, web pages 1.5 to 2.9 s, proxied API 0.4 s. These are not load measurements.

## Decimal series, operators and drift · 2026-12-14

ADR 0005 (`decimal-series/2`, `bounded-stack/2`, `realm-operator/1`, drift) and the BLS reference story. Windows 11, Gno v1.8.1 built from source (its `gno version` prints `develop`), Node.js v26.14.0.

- `gno test ./chain/dataset ./chain/model ./chain/compute ./chain/contrib/iqr ./chain/contrib/report`: all ok, including the four compute filetests for refusals across a realm boundary (a user registering an operator, an unknown operator, a duplicate name, a trend over one observation).
- `npm test`: 40 pass. `npm --prefix web test`: 20 pass. `npm --prefix web run typecheck`: clean. The browser and offline evaluators reproduce the realm's values on the same decimal vectors.
- `node scripts/dev-chain.mjs` on gnodev: deployed three core realms and, from separate accounts, the `report` and `iqr` contributor realms, then signed the 21 steps of `scripts/story.mjs` from `examples/data/bls-ces-benchmark-2025.json` (BLS, published 2026-02-11, public domain). The script asserted every recorded value, Gno replay, realm runner and drift: payroll mean 48.666 on the first print and 15.083 on the revision; best month 108.000; jobs added 584.000 as first published, recorded through the report realm; benchmark revision −403.000; median hourly earnings 37.155; interquartile spread by the Gno operator 11.170; trend −2.541 per month. Drift for `jobs-added-2025`: 584.000 pinned, 181.000 on v2.
- In the built-in browser against that chain: the composed record for the operator run names `x:iqr` and its registering realm, and says that only the chain replay recomputes it. The record that the report realm cited shows the realm as runner and the drift line. The badge reads "Reproducible · payrolls-mean v1 · 48.666" with "Data revised · v2 gives 15.083". The developers page lists the live operator registry.
- `scripts/release.ps1 story -Network dev` rehearsed against the development keybase up to the confirmation: it resolved the three keys, staged five realms under their signers' namespaces and listed 24 transactions with balances. It was answered "no" and sent nothing.

## Load · 2026-12-14

- Local read service on gnodev with the BLS story, `loadBackend` from `scripts/backend-load.mjs`: indexed routes 600 requests at concurrency 16, p95 18.75 ms; live Gno reads 160 at 8, p95 40.61 ms; sustained mixed load for 15 s at 12, 14,615 requests, 973 per second, p95 25.38 ms, p99 38.70 ms, no failures.
- Public site, measured lightly to respect the free plans: 80 requests at concurrency 4 across `/api/graph`, Gno replays of a run and a composed run, a proof download and discovery, through https://livinggraph.vercel.app to Render to Onyx at 14:00 UTC. All succeeded; p50 477 ms, p95 789 ms, max 2,035 ms.

## Version 2 on Onyx · 2026-12-14

The BLS story signed on `onyx-1` by three accounts with `scripts/release.ps1 story`: steward `g1z9jymvxrar74mxa0xv5043a9ey6zld9yrpqg0e` (dataset, model and compute realms, flat under its namespace), author `g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l` (the `report` realm) and challenger `g1pg7xltgmunfhyk9vlur4jzmr6yjw80rt3erys5` (the `iqr` operator realm). Blocks 1,857,227 to 1,857,572; every hash is in [the deployment manifest](deployment.json) under `onyxV2`.

- Onyx and gnoland-1 report `code_submission_policy` "inert": a new package is parked until the gpao approver oracle type-checks and enables it. Deployments sent with a 1000ugnot deposit ceiling stayed parked (`vm/qpkgmeta_json` status `inert`, "waiting for a package approver"); with a 10 GNOT ceiling each went live within minutes, and the script waited for status `live` before the next step.
- A local read service on the new realms (index from block 1,857,227) asserted the values from the BLS extract: model runs 48.666, 15.083 and 108.000; compute runs 584.000 (recorded through the report realm), 37.155, −403.000, 11.170 (the Gno operator `x:iqr`) and −2.541; every Gno replay a match; drift for `jobs-added-2025` 584.000 on v1 and 181.000 on v2; the operator registry lists `iqr` from the challenger's realm.
- `vm/qrender` of the report realm replays its citation in Gno and prints "The data was corrected after this was cited. On v2 the same method gives 181.000 thousand-jobs (-403.000)."


## December 17, 2026 public mainnet read check

- npm test passed 40 tests at the repository root. In web/, npm run typecheck, npm test (20 tests) and npm run build passed with Node.js 26.14.0 and Next.js 16.5.1 on Windows.
- A local production Next.js build used a loopback proxy to the public mainnet read service. Substituting HTTP 503 for classic run 1's individual lookup still rendered the mainnet result and its proof link through the live graph. Substituting HTTP 503 for payroll revision 2 displayed the comparison outage state without development sample values.
- The public landing page and its audited internal destinations returned HTTP 200. The public readiness endpoint reported a current mainnet index. All eight mainnet proof files verified against the release journal. The IQR proof uses the on-chain replay for its contributed operator.

### Featured mainnet records and Adena detection

The web type check, 20 web tests, and production build passed with Node.js 26.14.0 and Next.js 16.5.1 on Windows. An isolated Chromium session against the local production build and public mainnet read API checked the original, revised, and fork cards on desktop and their fit at 390 px in light and dark themes. The wallet sheet recovered from delayed injection using a mock Adena provider and connected to gnoland-1 without requesting a transaction. The response policy allowed only the official Chrome extension's inject.js bridge and kept the page's frame restriction. The test did not use a personal wallet or send a transaction.
