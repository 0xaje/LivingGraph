export function publicURL(): string {
  return (process.env.LIVINGGRAPH_PUBLIC_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}
