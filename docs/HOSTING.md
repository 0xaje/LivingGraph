# Host the LivingGraph read service

Run a long-lived Node.js process with one index writer and a persistent filesystem. A provider, domain, and public exposure can be selected separately. The checked-in rehearsal runs the hosted entry point against a disposable Gno chain.

## Set up the service

1. Pin the release commit and use Node.js 24 LTS, or a compatible runtime at or above 22.13 with `node:sqlite`. The hosted service has no npm production package dependencies. Use a dedicated service identity.
2. Mount a persistent local volume. Create a writable directory on it and reserve a separate backup location. For recovery, keep a copy of each snapshot off the service volume. Keep one writer per SQLite file.
3. Configure an archive RPC and the exact Dataset, Model and Compute paths on the same chain. Use the first confirmed Dataset package upload block as the index start. Retain access to `blockchain`, `block`, `block_results`, status, transaction receipts and realm reads from the relevant height.
4. Run `node --env-file=.env.hosted scripts/check-hosting.mjs --staged <staging-directory>`. This reads the chain, checks the staged files against the three callable realms and validates the first indexed block against its header and transaction results. Supply the staged directory from the release commit when verifying a deployment.
5. Run `node --env-file=.env.hosted scripts/start-hosted.mjs` or run `npm run start:hosted` with the same variables set in the host. Configure the supervisor to restart on failure. Hosted startup checks configuration and can open previously indexed evidence during an RPC outage. `/readyz` reflects the live fault. Only route public traffic through a TLS edge with per-client limits. Keep `/metrics` on the private monitoring path.

| Variable | Setting |
| --- | --- |
| `LIVINGGRAPH_RPC_URL` | The selected chain RPC. |
| `LIVINGGRAPH_CHAIN_ID` | Exact chain ID reported by that RPC. |
| `LIVINGGRAPH_DATASET_REALM`, `LIVINGGRAPH_MODEL_REALM`, `LIVINGGRAPH_COMPUTE_REALM` | Exact deployed `gno.land/r/…` paths. |
| `LIVINGGRAPH_GNOWEB_URL` | The public Gnoweb base for the deployment. |
| `LIVINGGRAPH_INDEX_DB` | An absolute file path in the existing writable volume directory. |
| `LIVINGGRAPH_INDEX_START_HEIGHT` | First committed Dataset upload block. Keep the same value when reopening the existing index. |
| `HOST`, `PORT` | Bind address and port. Defaults are `127.0.0.1` and `4173`. Use the address expected by the private edge. |
| `LIVINGGRAPH_READY_INDEX_LAG`, `LIVINGGRAPH_READY_CHECK_SECONDS` | Hosted readiness budgets. Defaults are 12 blocks and 30 seconds since the last index check. |

## Monitor and restore

- Probe `/healthz` for process liveness and `/readyz` for callable realms and indexed state within budget. An unavailable RPC makes readiness return `503` while health remains available. `/api/index/status` exposes the deployment checkpoint and the last observation.
- Scrape `/metrics` for HTTP status classes, request durations, active reads, overload rejections, index checkpoint, lag, check age, and sync failures. Configure alerts for sustained `5xx`, growing lag, stale probes and a rising saturation counter. Compare fresh HTTP load with the actual RPC on the selected host before setting production budgets.
- Back up the running index with `npm run backup:index -- <current-index.sqlite> <new-backup.sqlite>`. The command snapshots through SQLite, checks integrity, prints the checkpoint and SHA-256, and refuses to overwrite an existing file. Schedule it through the hosting platform with retention based on recovery needs. [SQLite snapshot semantics](https://sqlite.org/lang_vacuum.html)
- Restore with the same command using the backup as the source and a fresh index path as the destination. Verify the saved checksum before use. Start the hosted service with the restored database and the same chain, realm paths and start height. Verify a known receipt and run proof, then let the index resume against the archive RPC. The rehearsal covers a live snapshot and a restored hosted process serving a saved proof while RPC is down.
- For a full rebuild, use an empty file path and the original start height. Keep the previous database until the new index catches up and agreed proof hashes match. Preserve evidence and investigate if the RPC reports a different checkpoint.

Public-host performance, alert delivery, volume durability, and the actual mainnet RPC still need verification in the chosen environment. A hosting rehearsal and its logs do not authorize publishing the site or signing mainnet transactions.

## Host the web app in front of the read service

The public site is the Next.js app in `web/`. It is the only process that should face the internet; the read service stays on a private address behind it. See [ADR 0004](adr/0004-next-frontend.md).

1. Run the read service as above, bound to a private address (for example `HOST=127.0.0.1`, `PORT=4173`). Do not route public traffic to it directly, and keep `/metrics` private. The web app proxies only the public paths in [the API contract](openapi.json); a web test fails if the two drift.
2. Build and start the web app from the same release commit, with the repository's `docs/` beside `web/`:

   ```sh
   cd web && npm ci && npm run build
   LIVINGGRAPH_API_URL=http://127.0.0.1:4173 LIVINGGRAPH_PUBLIC_URL=https://<public-origin> npx next start --port 3000
   ```

3. Put TLS and per-client limits at the edge in front of port 3000. `LIVINGGRAPH_PUBLIC_URL` must be the exact public origin; it is used in share images, badges and copied links.
4. Probe the web app with `GET /status` and the read service with `/readyz`. The web app holds no keys and needs no secrets; every write is signed by the visitor in Adena.

## Recommended public setup at no cost: Vercel and Render

This is the setup behind the public site: https://livinggraph.vercel.app (web app) and https://livinggraph-read.onrender.com (read service, Onyx).

The two processes need different hosts. The web app suits Vercel's free Hobby plan: Next.js, a CDN, preview deployments and no lasting state. The read service does not suit Vercel. It runs continuously and indexes every block into a SQLite file. Render's free plan runs the repository's `Dockerfile` without a card, but it has two limits. It sleeps after 15 minutes without requests, and its disk does not survive a restart. The setup below works around both. A paid host with a volume, such as Railway, Fly.io or a VM, runs the same image with `/data` mounted and needs no workaround.

**Read service on Render (free)**

1. Create a Blueprint from the GitHub repository. Render reads `render.yaml` and creates the `livinggraph-read` service on the free plan. The Onyx variables are filled in, and `LIVINGGRAPH_METRICS_TOKEN` gets a random value, so `/metrics` answers 404 without `Authorization: Bearer <token>`.
2. Note the service URL (`https://….onrender.com`).
3. Keep it awake with a free uptime monitor, such as UptimeRobot or cron-job.org, that requests `https://….onrender.com/healthz` every 5 minutes. Render's 750 free instance hours a month cover one service running all month.
4. After any restart or redeploy, the index rebuilds from the start height. Measured from a home connection, a full Onyx rebuild of 2,036 blocks took 6 minutes. The LivingGraph transactions sit near the start, so existing records, proofs and discovery return in the first minutes, and `/readyz` reports `catching-up` until the head is reached.

**Web app on Vercel (free)**

1. Import the same repository and set the root directory to `web`. Keep "Include files outside the root directory in the Build Step" enabled. The `prebuild` step copies `evidence/deployment.json` and `docs/openapi.json` into `web/data/` so that they ship with the build.
2. Set `LIVINGGRAPH_API_URL` to the Render URL. Set `LIVINGGRAPH_PUBLIC_URL` to the site's public origin, then redeploy once the final domain is known.
3. Browsers talk only to the web app. Its `/api/*` proxy forwards the allow-listed read paths to the read service from Vercel's servers. If the read service is asleep or restarting, pages show the unreachable state and recover on reload.

**Switching to mainnet** means changing the read service variables to `gnoland-1`, the mainnet realm paths and their start height. One index file belongs to one chain. The web app labels the network from the read service, so it needs no change.

Per-client rate limits are not part of this setup. The read service caps concurrent work, and Vercel fronts the site. Put an edge such as Cloudflare in front of the read service before heavy public traffic.
