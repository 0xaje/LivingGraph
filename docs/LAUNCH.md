# Launch posts: YouTube and X

Ready to paste. Handles were checked on each organization's own website on December 14, 2026: Gno.land (gno.land and the DoraHacks page link to @_gnoland), DoraHacks (@DoraHacks), Adena (adena.app links to @adenaapp), U.S. Bureau of Labor Statistics (bls.gov links to @BLS_gov).

## YouTube

Upload `.local/video/livinggraph-demo.mp4`.

**Title** (under 100 characters)

```
LivingGraph: the data changed, the answer remembers | Reproducible research on Gno.land
```

**Description**

```
On February 11, 2026, the U.S. Bureau of Labor Statistics revised 2025 job growth from 584,000 to 181,000. Every report, slide and dashboard that quoted the first number became wrong, and nothing told them.

LivingGraph is an executable knowledge atlas built on Gno.land. Every result is a record tied to the exact dataset revision and the exact method that produced it, kept on chain:

- Replay in Gno: the realm recomputes any result from the data it pinned and says whether it matches. The chain does the arithmetic, not our servers.
- Drift: a record whose data was corrected later shows what the same, unchanged method gives on the latest revision.
- Composition: a report realm cites a result and notices the correction by itself. A challenger adds an operator written in Gno that becomes part of the method language.
- Proof you can check offline: download a proof file and verify it in your browser. Nothing is uploaded.
- Reading needs no wallet. Contributions are signed in Adena and tracked to the block.

Live on the Onyx testnet with official BLS data: three separate accounts, five realms, 24 confirmed transactions, every replay a match.

Try it: https://livinggraph.vercel.app
Code: https://github.com/0xaje/LivingGraph
Evidence (every transaction hash and height): https://github.com/0xaje/LivingGraph/blob/main/evidence/README.md
Report realm, rendered by the chain: https://onyx.testnets.gno.land/r/g19x5flpa6qgmnrgsewlxe35ne9derxk6k2rpk0l/report

Chapters
0:00 The benchmark revision
0:12 The problem: citations go stale
0:23 LivingGraph and how it works
0:38 Every number is a record, replayed in Gno
0:55 Drift and the living report
1:12 A Gno operator, the badge and the offline proof
1:26 On your phone, and why a chain

Built for the Gnome Tavern hackathon by Gno.land, hosted on DoraHacks.
Data: U.S. Bureau of Labor Statistics, Current Employment Statistics benchmark article, public domain. LivingGraph is not affiliated with or endorsed by the BLS or by Gno.land.

#Gnoland #Gno #OpenScience
```

**Settings**

| Field | Value |
|---|---|
| Thumbnail | `.local/submission/livinggraph-cover.png` |
| Audience | No, it's not made for kids |
| Visibility | Public (or Unlisted if you only want judges to see it) |
| Category | Science & Technology |
| Video language | English |
| Tags | LivingGraph, Gno.land, Gno, Gnome Tavern, DoraHacks, reproducible research, data provenance, smart contracts, Go, blockchain, BLS, jobs report |
| Captions | None needed: the video has on-screen text and no speech |
| Comments | On |

Each chapter is at least 10 seconds, which YouTube requires before it shows chapters.

## X

One long post (X Premium). Attach the video file itself, `.local/video/livinggraph-demo.mp4`, so it plays inline, and replace `YOUTUBE_LINK` with the YouTube link.

```
On February 11, 2026, the U.S. Bureau of Labor Statistics published its annual benchmark revision. Job growth for 2025, first reported as 584,000, became 181,000. A cut of 403,000 jobs.

Every report, slide and dashboard that quoted the first number became wrong overnight, and nothing told them. Spreadsheets overwrite. Notebooks drift. Citations go stale.

So I built LivingGraph on @_gnoland: an executable knowledge atlas where the data can change, and the answer remembers.

How it works

Every result in LivingGraph is a record. It is tied to the exact dataset revision and the exact method that produced it, and it lives on chain. A correction never overwrites the original. It adds a new revision signed by the dataset's owner, and the first print stays readable at the same address forever.

What you can do with it

1. Replay in Gno. Open any record and press one button. The realm recomputes the result from the exact data it pinned and tells you whether it matches. The chain does the arithmetic, not my servers.

2. See the drift. Open a record from before the correction and it tells you: "Recorded 584.000 on v1. On the latest revision, v2, the same method gives 181.000 (−403.000). The method did not change; the data did." The embeddable badge carries the same line, so a citation on any website says when its data moved.

3. Build on top of it. Other programs can use the records. A report realm cites a result and notices the correction by itself every time it renders. A challenger adds a new operator written in Gno, and it becomes part of the method language for everyone.

4. Check the proof yourself. Download a proof file and verify it offline in your browser. Nothing is uploaded, and you don't have to trust me.

5. No wallet needed to read. Anyone can explore every record and replay without connecting a wallet. Contributions are signed in @adenaapp and tracked to the block by their hash.

Why a chain

A database administrator could quietly edit a number. Here nobody can, including me. The replay does not depend on my website either: Gnoweb and gnokey reach the same records directly. And who published the data, who wrote the method and who challenged it are signatures, not form fields.

What is live today

Running on the Gno.land Onyx testnet with official BLS data:
- 5 realms written in Gno
- 3 separate accounts: a data steward, a method author and a challenger
- 24 confirmed transactions
- every recorded result matches the official figures, and every replay returns a match

Everything is open source, with tests for every realm and every transaction hash recorded as evidence.

Try it (no wallet needed): https://livinggraph.vercel.app
Code: https://github.com/0xaje/LivingGraph
Full video: YOUTUBE_LINK

Built for the Gnome Tavern hackathon by @_gnoland, hosted on @DoraHacks.

Data: U.S. Bureau of Labor Statistics, public domain. Not affiliated with or endorsed by the BLS.

#Gnoland #Gno #GnomeTavern
```

### Tagging

- **@_gnoland** (the chain and the hackathon organizer) and **@DoraHacks** (the host): tagged.
- **@adenaapp**: tagged where the wallet is mentioned.
- **@BLS_gov**: not tagged. The data is credited by name; tagging a government agency in a promotion can read as an endorsement, which the BLS has not given.
- Update "Onyx testnet" to mainnet in later posts once the mainnet deployment is live.
