// Stable, chain-qualified URLs for every object.
export const routes = {
  run: (chain: string, id: number | string) => `/r/${chain}/${id}`,
  computeRun: (chain: string, id: number | string) => `/cr/${chain}/${id}`,
  dataset: (chain: string, id: string) => `/d/${chain}/${id}`,
  revision: (chain: string, id: string, v: number) => `/d/${chain}/${id}/v/${v}`,
  model: (chain: string, id: string) => `/m/${chain}/${id}`,
  computeMethod: (chain: string, id: string) => `/c/${chain}/${id}`,
  tx: (chain: string, hash: string) => `/tx/${chain}/${hash}`,
  user: (address: string) => `/u/${address}`,
  compare: (a: number, b: number) => `/compare?a=${a}&b=${b}`,
  embed: (chain: string, id: number | string) => `/embed/r/${chain}/${id}`,
};
