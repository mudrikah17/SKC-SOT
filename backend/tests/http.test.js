import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createApp } from "../src/app.js";
import { notFound, errorHandler } from "../src/middleware/errors.js";
import { closeResources } from "../src/utils/lifecycle.js";

async function withServer(pool, run) {
  const server = createServer(createApp({ pool }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { await run(`http://127.0.0.1:${address.port}`, server); }
  finally { await closeResources(server, null); }
}

test("health mengembalikan envelope siap saat query DB berhasil", async () => {
  await withServer({ execute: async () => [[{ ready: 1 }]] }, async (base) => {
    const response = await fetch(`${base}/api/v1/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.deepEqual(body.data, { status: "ok", database: "up", version: "v1" });
    assert.match(response.headers.get("x-request-id"), /^[0-9a-f-]{36}$/);
  });
});
test("health mengembalikan 503 tanpa detail DB saat query gagal", async () => {
  await withServer({ execute: async () => { throw new Error("secret host and query"); } }, async (base) => {
    const response = await fetch(`${base}/api/v1/health`);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.meta.code, "DATABASE_UNAVAILABLE");
    assert.equal(JSON.stringify(body).includes("secret host"), false);
  });
});
test("404 memiliki envelope seragam dan request ID", async () => {
  await withServer({ execute: async () => [] }, async (base) => {
    const response = await fetch(`${base}/api/v1/unknown`);
    const body = await response.json();
    assert.equal(response.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.meta.code, "NOT_FOUND");
    assert.equal(body.meta.requestId, response.headers.get("x-request-id"));
  });
});
test("handler error tidak membocorkan detail internal", () => {
  let status;
  let body;
  const res = { headersSent: false, status(value) { status = value; return this; }, json(value) { body = value; return this; } };
  errorHandler(new Error("private SQL and password"), { id: "rid" }, res, () => {});
  assert.equal(status, 500);
  assert.equal(body.meta.code, "INTERNAL_ERROR");
  assert.equal(JSON.stringify(body).includes("private SQL"), false);
});
test("request body JSON rusak memakai envelope 400", async () => {
  await withServer({ execute: async () => [] }, async (base) => {
    const response = await fetch(`${base}/api/v1/health`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.success, false);
  });
});
test("closeResources mengakhiri pool", async () => {
  let ended = false;
  await closeResources(null, { end: async () => { ended = true; } });
  assert.equal(ended, true);
});

test("closeResources menutup listener dan pool", async () => {
  const server = createServer((_req, res) => res.end("ok"));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let ended = false;
  await closeResources(server, { end: async () => { ended = true; } });
  assert.equal(server.listening, false);
  assert.equal(ended, true);
});
