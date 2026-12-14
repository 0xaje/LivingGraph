process.env.LIVINGGRAPH_HOSTED = '1';
try {
  await import('../app/server.mjs');
} catch (error) {
  console.error('Hosted backend:', error.message);
  process.exitCode = 1;
}
