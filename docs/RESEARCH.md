# Research and implications

## Gno.land and ecosystem

- The manifesto connects publicly readable smart contracts to verifiable software and transparent collaboration. Make source, state and replay pathways visible in the product. [Manifesto](https://docs.gno.land/manifesto/)
- Realms supply persistent state and GnoVM execution. Pure packages suit primitives but do not own mutable knowledge state. Treat the immediate caller, origin signer, explicit realm crossing and storage-context as distinct. Pin behavior to the release tested and use executable cross-realm evidence. [Realms](https://docs.gno.land/resources/realms/) · [Interrealm v2](https://docs.gno.land/resources/gno-interrealm-v2/)
- Gnoweb already offers source and actions, so retain it as a native read/write entry point. gnokey provides transaction operations and ABCI query access. GnoConnect is a wallet interoperability direction, and Adena is a candidate for the web workspace. A rendered or evaluated RPC value depends on the selected node and is not a transaction inclusion proof. [Starter](https://docs.gno.land/builders/getting-started/) · [gnokey](https://docs.gno.land/users/interact-with-gnokey/) · [GnoConnect](https://docs.gno.land/resources/gnoconnect/)
- Native content can be browsed in Gnoweb without a custom front end. Retain both Gnoweb and a purpose-built provenance view.
- Onyx's documented network identity is onyx-1. The public status call returned that network locally. Its protocol/version field alone did not determine the release. Review upgrade ledger and exercise a deploy-compatible toolchain. [Networks](https://docs.gno.land/resources/gnoland-networks/) · [Onyx upgrades](https://github.com/gnolang/gno/blob/chain/mainnet/misc/deployments/onyx.gno.land/UPGRADES.md)

## Product and experience

| Principle | How LivingGraph applies it |
|---|---|
| Make dependencies visible next to output. | Record the resolved revision with an explicit execution. |
| Keep runnable methods, inputs and explanation adjacent. | Make replay independent of any one user's session. |
| Strong data and computation semantics aid reuse. | Use small, inspectable typed modules and documented units. |
| Combine discovery, public results and reuse. | Bind each public result to immutable inputs and its contributor's method. |
| Give direct access to an exact version and visible lineage. | Include input, method and output in execution evidence. |
| Let one underlying object support several views. | Keep relationships and schema explicit across graph and list. |
| Keep the object under review in context. | Keep mutation entry points close to the selected artifact. |
| Give every state a stable, inspectable name. | Separate confirmation, network context and verified execution claims. |
| Clear navigation, descriptive controls and predictable touch behavior. | Provide graph-independent navigation and reduced-motion support. |

## Competition

Gno.land's December 11 update requires a mainnet deployment for judging and prizes. Final screening for the GNOT allocation closes December 16 at 02:00 WAT. The final submission deadline is December 18 at 02:00 WAT. Use the same deployer key on both networks if relying on the allocation. Reported judging dimensions are technical quality, creativity, user appeal and documentation/demo. [Organizer update](https://x.com/_gnoland/status/2131425976332730521) · [DoraHacks](https://dorahacks.io/hackathon/gnome-tavern/detail)
