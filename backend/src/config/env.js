const required = ["DB_HOST", "DB_USER", "DB_NAME", "AUTH_JWT_SECRET"];

function positiveInteger(value, name, fallback) {
  const raw = value ?? String(fallback);
  if (!/^[1-9]\d*$/.test(String(raw))) throw new Error(`${name} harus bilangan bulat positif`);
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed)) throw new Error(`${name} di luar rentang aman`);
  return parsed;
}

export function parseEnv(source = process.env) {
  const missing = required.filter((key) => typeof source[key] !== "string" || source[key].trim() === "");
  if (missing.length) throw new Error(`Konfigurasi wajib belum diisi: ${missing.join(", ")}`);

  if (Buffer.byteLength(source.AUTH_JWT_SECRET, "utf8") < 32) throw new Error("AUTH_JWT_SECRET harus minimal 32 byte");

  const nodeEnv = source.NODE_ENV ?? "development";
  if (!["development", "test", "production"].includes(nodeEnv)) {
    throw new Error("NODE_ENV harus development, test, atau production");
  }

  return Object.freeze({
    nodeEnv,
    auth: Object.freeze({ jwtSecret: source.AUTH_JWT_SECRET, issuer: "skc-backend", audience: "skc-api", expiresInSeconds: 900 }),
    host: source.HOST?.trim() || "127.0.0.1",
    port: positiveInteger(source.PORT, "PORT", 3001),
    database: Object.freeze({
      host: source.DB_HOST.trim(),
      port: positiveInteger(source.DB_PORT, "DB_PORT", 3306),
      user: source.DB_USER.trim(),
      password: source.DB_PASSWORD ?? "",
      name: source.DB_NAME.trim(),
      connectionLimit: positiveInteger(source.DB_CONNECTION_LIMIT, "DB_CONNECTION_LIMIT", 10),
      connectTimeout: positiveInteger(source.DB_CONNECT_TIMEOUT_MS, "DB_CONNECT_TIMEOUT_MS", 5000),
    }),
  });
}


