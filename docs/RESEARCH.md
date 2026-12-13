# Research and implications

## Gno.land and ecosystem

- The manifesto connects publicly readable smart contracts to verifiable software and transparent collaboration. Make source, state and replay pathways visible in the product. [Manifesto](https://docs.gno.land/manifesto/)
- Realms supply persistent state and GnoVM execution. Pure packages suit primitives but do not own mutable knowledge state. Treat the immediate caller, origin signer, explicit realm crossing and storage-context as distinct. Pin behavior to the release tested and use executable cross-realm evidence. [Realms](https://docs.gno.land/resources/realms/) · [Interrealm v2](https://docs.gno.land/resources/gno-interrealm-v2/)
- Gnoweb already offers source and actions, so retain it as a native read/write entry point. gnokey provides transaction operations and ABCI query access. GnoConnect is a wallet interoperability direction, and Adena is a candidate for the web workspace. A rendered or evaluated RPC value depends on the selected node and is not a transaction inclusion proof. [Starter](https://docs.gno.land/builders/getting-started/) · [gnokey](https://docs.gno.land/users/interact-with-gnokey/) · [GnoConnect](https://docs.gno.land/resources/gnoconnect/)
- Boards shows that native content can be browsed without a custom front end. GnoSwap and GnoScan show separate consumer and operational entry points. Retain both Gnoweb and a purpose-built provenance view. [Boards](https://docs.gno.land/users/example-boards/) · [Ecosystem](https://sale.gno.land/)
- Onyx's documented network identity is onyx-1. The public status call returned that network locally. Its protocol/version field alone did not determine the release. Review upgrade ledger and exercise a deploy-compatible toolchain. [Networks](https://docs.gno.land/resources/gnoland-networks/) · [Onyx upgrades](https://github.com/gnolang/gno/blob/chain/mainnet/misc/deployments/onyx.gno.land/UPGRADES.md)

## Product and experience

| Product | Principle to apply | Boundary for LivingGraph |
|---|---|---|
| [Observable](https://observablehq.github.io/framework/) | Make dependencies visible next to output. | Record the resolved revision with an explicit execution. |
| [Jupyter](https://docs.jupyter.org/en/latest/) | Keep runnable methods, inputs and explanation adjacent. | Make replay independent of a user's notebook session. |
| [Wolfram](https://www.wolfram.com/language/) | Strong data and computation semantics aid reuse. | Use small, inspectable typed modules and documented units. |
| [Dune](https://docs.dune.com/) | Combine discovery, public queries and query reuse. | Bind each public result to immutable inputs and its contributor's method. |
| [GitHub](https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files) | Direct access to an exact version and visible lineage. | Include input, method and output in execution evidence. |
| [Notion](https://www.notion.com/help/intro-to-databases) | A single underlying object supports several views. | Keep relationships and schema explicit across graph and list. |
| [Linear](https://linear.app/method) | Focus navigation and keep the object under review in context. | Keep mutation entry points close to the selected artifact. |
| [Vercel](https://vercel.com/docs/deployments) | Give deployments stable inspectable states and preview URLs. | Separate confirmation, network context and verified execution claims. |
| [Awwwards mobile criteria](https://www.awwwards.com/mobile-excellence-guidelines.pdf) | Clear navigation, descriptive controls and predictable touch behavior. | Provide graph-independent navigation and reduced-motion support. |

## Competition and demonstration

TabTally and Tavern Tab show the value of a very short real story, a native realm, and runnable source. The award-winning Compose and Replay demonstrate two adjacent ideas: immutable dataset manifests and provenance replay. LivingGraph combines exact dataset revision, independent method authorship, signed runs and comparable forks. Hearth is the user-supplied benchmark for independently authored composability. Public primary Hearth materials were not located, so no verification or feature ranking is claimed. [TabTally](https://github.com/solwhalelabs/tabtally) · [Tavern Tab](https://github.com/koomboecha/gnome-tavern-tab) · [Compose](https://ethglobal.com/showcase/compose-18anb) · [Replay](https://ethglobal.com/showcase/replay-ur2df)

Gno.land's December 11 update requires a mainnet deployment for judging and prizes. Final screening for the GNOT allocation closes December 16 at 02:00 WAT. The final submission deadline is December 18 at 02:00 WAT. Use the same deployer key on both networks if relying on the allocation. The initial DoraHacks listing was inaccessible during research and older listings still give testnet-only instructions. Reported judging dimensions are technical quality, creativity, user appeal and documentation/demo. [Organizer update](https://x.com/_gnoland/status/2131425976332730521) · [Readable copy of organizer update](https://teapawt.org/_gnoland/article/2131425976332730521) · [DoraHacks](https://dorahacks.io/hackathon/gnome-tavern/detail) · [Earlier listing](https://competehub.dev/en/competitions/dorahacksgnome-tavern)
