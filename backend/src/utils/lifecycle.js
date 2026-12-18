export async function closeResources(server, pool) {
  let closeError;
  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  } catch (error) {
    closeError = error;
  }
  try {
    if (pool) await pool.end();
  } catch (error) {
    closeError ??= error;
  }
  if (closeError) throw closeError;
}
