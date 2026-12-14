# Deployment

Mainnet competition release is covered by [the mainnet runbook](MAINNET.md).

## Local and shared environments

Use a fresh gnodev for local testing. Write calls use the active gnokey keybase or a wallet connected to the intended chain. Test on Onyx with a funded dedicated wallet, a namespace the signer can publish to, and the tested toolchain. Check public RPC /status against onyx-1. See the [official getting started guide](https://docs.gno.land/builders/getting-started/), [network table](https://docs.gno.land/resources/gnoland-networks/) and [package policy](https://docs.gno.land/users/power-users/).

Deploy dataset before model and compute. Stage clean package directories with `node scripts/stage-realms.mjs <owned-namespace-or-address> <new-directory>`. This updates the three module identities and both dataset imports together. The printed paths are the addpkg targets. Confirm namespace access and package policy before signing, and check activation after signing. Estimate gas and storage against the target and confirm each addpkg transaction before dependent deployment. Query the target realms through Gnoweb and the ABCI render API, then follow the independent contribution sequence in [DEMO.md](DEMO.md) and the composed method in [BACKEND.md](BACKEND.md).

Host the read service with a Node-compatible deployment. Set HOST to the intended interface and provide LIVINGGRAPH_RPC_URL, LIVINGGRAPH_CHAIN_ID, LIVINGGRAPH_DATASET_REALM, LIVINGGRAPH_MODEL_REALM and LIVINGGRAPH_GNOWEB_URL for the same network. Verify the HTML, config and graph endpoints. Check service health, RPC timeouts and observed heights. Never point a deployment at an implicit moving testnet alias when signing.

Record network, version, path, signer address, source commit, UTC date, addpkg hash, confirmed height, and success/failure in the deployment manifest. Record proof transactions separately. Leave unavailable fields unpopulated until verified. Mainnet and a public competition submission require the owner's authorization.
