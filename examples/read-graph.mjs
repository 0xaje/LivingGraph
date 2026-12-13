import {GnoClient} from '../sdk/client.mjs';

const client = new GnoClient({
  rpc: process.env.LIVINGGRAPH_RPC_URL ?? 'http://127.0.0.1:26657',
  chain: process.env.LIVINGGRAPH_CHAIN_ID ?? 'dev',
  datasetRealm: process.env.LIVINGGRAPH_DATASET_REALM ?? 'gno.land/r/livinggraph/dataset',
  modelRealm: process.env.LIVINGGRAPH_MODEL_REALM ?? 'gno.land/r/livinggraph/model',
});

try {
  const graph = await client.graph();
  console.log(JSON.stringify(graph, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
