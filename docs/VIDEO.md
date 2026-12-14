# Demo video script

**LivingGraph · "The data changed. The answer remembers."** · 1920×1080, 30 fps, 1:48 · no voiceover: an original synthesized score with a hit on every cut, normalized to -16 LUFS.

Every number on screen is real: official U.S. Bureau of Labor Statistics data ([extract](../examples/data/bls-ces-benchmark-2025.json)), recorded on the Onyx testnet and replayed in Gno ([evidence](../evidence/README.md#version-2-on-onyx--2026-12-14)). Product footage is captured from https://livinggraph.vercel.app, not mocked up. The video is rendered from code: `node scripts/video/render.mjs` (see the end of this file).

Look: the site's dark theme. Background #0C0D10 with a slow violet and amber glow, paper ink #F2EFE8, violet accent #A594FF, green #6FE3B8 for "match", amber #F2B55A for forks and corrections. Headlines in Newsreader (upright plus italic), labels in IBM Plex Mono, body in Schibsted Grotesk. Copy follows the brand rules: sentence case, no exclamation marks, no hype words.

## Scenes

| # | Time | On screen | Motion | Sound |
|---|---|---|---|---|
| 1 | 0:00–0:05 | Mono dateline types on: `FEB 11, 2026 · 08:30 ET · WASHINGTON`. Below: *The Bureau of Labor Statistics publishes its annual benchmark revision.* | Typewriter, cursor blink, slow push in | Low drone fades in |
| 2 | 0:05–0:12 | Huge number counts up: **584,000** *jobs added in 2025, as first published.* Then an amber strike-through and a second count: **181,000** *after the revision.* Chip: `−403,000` | Count-up, strike draws left to right, number drops away | Hit on the strike |
| 3 | 0:12–0:18 | Headline: **The data changed.** Under it, a stack of quoting documents (a report, a slide, a chart) still showing 584,000, each tagged `stale`. | Cards slide up and fan out; `stale` tags stamp in amber | Whoosh, three ticks |
| 4 | 0:18–0:23 | Three chips in a row: *Spreadsheets overwrite. Notebooks drift. Citations go stale.* | Each chip fades in on a beat | Ticks |
| 5 | 0:23–0:30 | Logo: the ring mark draws (three rings, the pinned dot), wordmark **LivingGraph**. Tagline: **The data changed.** *The answer remembers.* Sub: *An executable knowledge atlas on Gno.land.* | Rings draw on, tagline types in two beats | Rising swell, then a soft bell |
| 6 | 0:30–0:38 | Eyebrow *How it works*, headline **Three accounts.** *One record nobody can rewrite.* Three cards with real addresses: *Data steward* publishes the BLS tables and the revision, *Method author* computes and cites in a report, *Challenger* forks and adds a Gno operator. Strands converge on a Gno.land node, then `1 · Publish · 2 · Compute · 3 · Replay` and `48.666 ● replayed · match`. Footer: `Onyx testnet · 5 realms · 3 accounts · 24 transactions · blocks 1,857,227 – 1,857,572` | Cards rise, strands draw to the centre, node pops | Three plucks |
| 7 | 0:38–0:47 | Laptop: the live home page, record № 0001 `48.666`, *Replayed in Gno · match*. Caption: **Every number is a record** *you can replay.* | Laptop rises in, slow zoom onto the record card | Bed continues |
| 8 | 0:47–0:55 | Laptop: run 1 after **Replay in Gno**, the panel reads `48.666 · matches the record` beside the *Replayed in Gno · match* seal. Caption: **Replayed by the chain,** *not by our servers.* | Zoom to the replay panel | Chime |
| 9 | 0:55–1:04 | Laptop: composed run 1, *Since this run*: `Recorded 584.000 on v1. On the latest revision, v2, jobs-added-2025 gives 181.000 (−403.000). The method did not change; the data did.` Caption: **Drift.** *What the same method says today.* | Zoom on the sentence; the amber delta highlights | Low hit on the delta |
| 10 | 1:04–1:12 | Laptop: Gnoweb, the report realm rendered by the chain itself: *A living report... The data was corrected after this was cited.* Caption: **A report that notices corrections,** *written in Gno.* | Pan down the page to the correction | Bell |
| 11 | 1:12–1:19 | Laptop: composed run 4, the program `x:iqr`, *from gno.land/r/g1pg7x…/iqr*, 11.170 USD/hour. Caption: **Anyone can extend the method language,** *in Gno.* | Zoom on the program row | Pluck |
| 12 | 1:19–1:26 | The embeddable badge, `Reproducible · payrolls-mean v1 · 48.666 ✓ · Data revised · v2 gives 15.083`, above the offline proof verifier: *livinggraph-run-1-proof.json: run 1 reproduces 48.666 on onyx-1* with its five checks. Caption: **A living citation** *that says when the data moved.* | Badge drops in, proof rises | Ticks |
| 13 | 1:26–1:33 | Phone frame with the live home page at phone size. Headline: **Open it anywhere.** *No wallet to read.* Chip: `livinggraph.vercel.app` | Phone slides up and settles | Whoosh |
| 14 | 1:33–1:41 | Eyebrow *Why a chain*, headline **Research you can check,** *not just trust.* Three cards: *Revisions cannot be rewritten.* · *Replay does not depend on us.* · *Other programs build on it.* Footer: *Live on the Onyx testnet: five realms, three accounts, every run replayed with a match.* `Data · U.S. BLS · public domain` | Cards rise in sequence | Three hits |
| 15 | 1:41–1:48 | End card: ring mark, **The data changed.** *The answer remembers.* Pills: `livinggraph.vercel.app` · `Built on Gno.land` · `github.com/0xaje/LivingGraph`. Small print: *Testnet build on Onyx. Not affiliated with or endorsed by the U.S. Bureau of Labor Statistics.* | Rings settle, slow fade | Bell, drone resolves |

The GitHub pill shows only once the repository is public: render with `--github` after that. Without the flag it is left out.

## Production

- `scripts/video/capture.mjs` takes the product shots from the live site with Playwright at 1440×900 (laptop) and 390×844 (phone), at 2× scale.
- `scripts/video/film.html` holds every scene and a single `render(t)` function that places everything for time t.
- `scripts/video/render.mjs` draws every frame with `window.render(t)` (exact and repeatable), synthesizes the score in Node (original audio, nothing licensed), and encodes `.local/video/livinggraph-demo.mp4` with H.264 and AAC through ffmpeg. `--stills 5,30,50` renders single frames for review. A full render takes about seven minutes.
