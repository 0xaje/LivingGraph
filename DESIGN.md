# LivingGraph design system

The live reference is the site's brand page (`/brand`, source `web/app/(site)/brand/page.tsx`). This file records the direction and the rules the code follows.

## Direction

A record from a working research instrument. The home page opens with a human idea: decisions outlive the data that produced them. Every result appears as a **Result Record**, a paper card that names its value, unit, method, pinned revision, recorder, block and chain. When Gno replays a result and it matches, a "Replayed in Gno · match" stamp appears. The **Story Graph** on the home page walks through a real trail step by step. The **Atlas** shows the same relationships as a graph and as an equivalent sortable list.

## Type and colour

- Display and wordmark: Newsreader, with an italic line for the editorial voice. Interface: Schibsted Grotesk. Execution metadata such as hashes, blocks, realm paths and values: IBM Plex Mono. The fonts load through `next/font`.
- Each colour has a single role in both themes: Ink is the page, Paper is the Result Record, Accent is actions and pinned rings, Verified marks matches only, Fork is the amber used for forks and lineage, and Danger marks failures and mismatches. The light-theme values pass WCAG 2.2 AA contrast on the surfaces where they appear. `web/scripts/ui-sweep.mjs` checks this.
- The mark is a set of concentric revision rings around a core. Downloadable SVGs are on `/brand`.

## Interaction and evidence

- A status must show what produced it. Every page shows the network pill (local, testnet or mainnet) and the observed block. Development data is labelled as such. A match appears only after a Gno replay or the browser recomputation has returned one.
- The reading path never needs a wallet. Adena is only asked for after **Connect Adena** or **Sign in Adena**. A missing receipt never triggers a second signature.
- Contribute is a five-step flow: Choose, Prepare, Review, Sign, Receipt. Review shows exactly what Adena will sign. The receipt tracks Signed, Broadcast, In block and Executed by exact hash.
- Shapes, labels and dashed fork connectors complement colour. Reduced motion stops moving signals and animated counters. Every scrolling region can be reached by keyboard. Layouts hold at 360 px.
- Empty, partial, stale and unavailable states say which of these they are and what to do next.

## History

The first explorer in `app/public` used Space Grotesk and Instrument Serif. Its references were Perkz's ownership walkthrough ([perkz.fun](https://perkz.fun/)) and Clobell's timeline and receipts ([clobell.xyz](https://clobell.xyz/)). It remains in the repository for the signed local proof and for parity with native Gnoweb. [ADR 0004](docs/adr/0004-next-frontend.md) records the move to the Next.js app.
