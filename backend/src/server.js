import { createServer } from "node:http";
import { parseEnv } from "./config/env.js";
import { createDatabasePool } from "./config/database.js";
import { createApp } from "./app.js";
import { closeResources } from "./utils/lifecycle.js";

let config;
try {
  config = parseEnv();
} catch (error) {
  process.stderr.write(`Konfigurasi tidak valid: ${error.message}\n`);
  process.exit(1);
}

const pool = createDatabasePool(config.database);
const server = createServer(createApp({ pool, authConfig: config.auth }));
server.listen(config.port, config.host, () => {
  process.stdout.write(`SKC backend listening on ${config.host}:${config.port}\n`);
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  process.stdout.write(`Menerima ${signal}; menutup server dan pool\n`);
  try {
    await closeResources(server, pool);
    process.exitCode = 0;
  } catch {
    process.stderr.write("Gagal menutup resource dengan bersih\n");
    process.exitCode = 1;
  }
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

