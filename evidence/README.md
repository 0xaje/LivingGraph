# Evidence

## Executed on December 14, 2026

- Gno v1.8.1 source commit 296f29ac3a70e2110bdc84c0975aa43625b31132 on Windows. All five tests passed with `gno test -v ./chain/dataset ./chain/model`. The source-built CLI reports develop because the release version was not injected at build time.
- Two Node read-client tests passed. Application JavaScript parsed with `npm run check`.
- The isolated signed proof confirmed both package uploads and eight application transactions with two disposable contributors. It rejected a foreign publisher, a stale revision and an out-of-range observation. Historical v1 replay returned 20.000 after v2 was published. The latest v2 run returned 36.000 and its independent fork returned 48.000 on v2.
- The same chain powered native Gnoweb, the browser API and a real Chromium browser. The browser checks exercised graph selection, exact version reads, read-only Gno replay, independent browser replay, wrong-chain link rejection, model comparison, list search, mobile deep linking, theme switching and horizontal overflow.
- The public mainnet RPC reported gnoland-1 at height 2266571. The read-only preflight did not find readable source at the example LivingGraph paths. Mainnet package uploads, activation and wallet interactions are pending. The public Onyx RPC reported onyx-1. [Shared deployment manifest](deployment.json)

The [signed local receipts](local-proof.json) include local transaction hashes, events and observed graph results. They cannot be queried on a public explorer. Use the local-proof script to repeat the run against fresh state.
