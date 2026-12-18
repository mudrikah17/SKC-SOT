import test from "node:test";
import assert from "node:assert/strict";
import { createDatabasePool, poolOptions, checkDatabase } from "../src/config/database.js";

test("pool menggunakan konfigurasi aman tanpa multi-statement dan konversi uang ke float", () => {
  const options = poolOptions({ host: "db", port: 3306, user: "app", password: "secret", name: "skc", connectionLimit: 4, connectTimeout: 1000 });
  assert.equal(options.multipleStatements, false);
  assert.equal(options.decimalNumbers, false);
  assert.equal(options.connectionLimit, 4);
  assert.equal(options.database, "skc");
});
test("pool dibuat dari driver terinjeksi", () => {
  let captured;
  const expected = { host: "db", port: 3306, user: "u", password: "p", name: "n", connectionLimit: 2, connectTimeout: 99 };
  const pool = createDatabasePool(expected, { createPool(options) { captured = options; return { ok: true }; } });
  assert.deepEqual(pool, { ok: true });
  assert.equal(captured.host, "db");
});
test("readiness melakukan query parameter tetap dan meneruskan kondisi gagal", async () => {
  let sql;
  await checkDatabase({ execute: async (query) => { sql = query; return [[{ ready: 1 }]]; } });
  assert.equal(sql, "SELECT 1 AS ready");
  await assert.rejects(checkDatabase({ execute: async () => { throw new Error("offline"); } }), /offline/);
});
