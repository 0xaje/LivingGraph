# Deployment

## Local and shared environments

Use a fresh gnodev for local testing. Write calls use the active gnokey keybase or a wallet connected to the intended chain. Test on Onyx with a funded dedicated wallet, a namespace the signer can publish to, and the tested toolchain. Check public RPC /status against onyx-1. See the [official getting started guide](https://docs.gno.land/builders/getting-started/), [network table](https://docs.gno.land/resources/gnoland-networks/) and [package policy](https://docs.gno.land/builders/namespace/).

Deploy dataset before model. If the assigned namespace differs from livinggraph, change both module declarations, the import and local module replacement together. Confirm package policy and activation before signing. Keep local replacement paths for development only if accepted by deployment policy; publish a clean staging copy without local replacements and test the staging copy as part of deployment. Estimate gas and storage against the target and confirm each addpkg transaction before dependent deployment. Query the target realms through Gnoweb and the ABCI render API, then follow the independent account sequence in DEMO.md.

Host the read service with a Node-compatible deployment. Set HOST to the intended interface and provide LIVINGGRAPH_RPC_URL, LIVINGGRAPH_CHAIN_ID, LIVINGGRAPH_DATASET_REALM, LIVINGGRAPH_MODEL_REALM and LIVINGGRAPH_GNOWEB_URL for the same network. Verify the HTML, config and graph endpoints. Check service health, RPC timeouts and observed heights. Never point a deployment at an implicit moving testnet alias when signing.

Record network, version, path, signer address, source commit, UTC date, addpkg hash, confirmed height, and success/failure in the deployment manifest. Record proof transactions separately. Leave unavailable fields unpopulated until verified. Mainnet and a public competition submission require the owner's authorization.
