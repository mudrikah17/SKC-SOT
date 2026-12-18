import test from "node:test";
import assert from "node:assert/strict";
import { createMasterService } from "../src/services/masterService.js";
import { createProductRepository } from "../src/repositories/productRepository.js";
import { createCustomerRepository } from "../src/repositories/customerRepository.js";
import { createMasterController } from "../src/controllers/masterController.js";
import { createMasterRouter } from "../src/routes/master.js";
import { HttpError } from "../src/utils/errors.js";
import express from "express";
import { once } from "node:events";

const emptyRepo = () => ({ list: async () => ({ rows: [], total: 0 }), get: async () => null, create: async (x) => x, update: async () => null, archive: async () => null });
function servicesWith(overrides = {}) { return createMasterService({ products: emptyRepo(), customers: emptyRepo(), suppliers: emptyRepo(), ...overrides }); }

test("master service validates payload, excludes stock writes, and checks roles", async () => {
  const seen = [];
  const products = { ...emptyRepo(), create: async (x) => { seen.push(x); return x; } };
  const services = servicesWith({ products });
  await assert.rejects(services.products.create("Staf Gudang", { code: "A", name: "A", unit: "pcs", minimum: 0, buyPrice: 1, sellPrice: 2 }), (e) => e instanceof HttpError && e.status === 403);
  await assert.rejects(services.products.create("Admin Operasional", { code: "A", name: "A", unit: "pcs", minimum: 0, buyPrice: 1, sellPrice: 2, stock: 12 }), (e) => e.code === "VALIDATION_ERROR");
  const created = await services.products.create("Admin Operasional", { code: "prd-1", name: "Produk", unit: "tabung", minimum: 2, buyPrice: 20000, sellPrice: 30000 });
  assert.equal(created.code, "PRD-1"); assert.equal("stock" in seen[0], false);
  await assert.rejects(services.products.list("Staf Keuangan", {}), (e) => e.status === 403);
  await assert.rejects(services.products.list("Admin Utama", { sortBy: "id; DROP TABLE products" }), (e) => e.status === 400);
  const archivedServices = servicesWith({ products: { ...emptyRepo(), get: async () => ({ id: "old", archived: 1 }) } });
  await assert.rejects(archivedServices.products.get("Staf Gudang", "old"), (e) => e.status === 404);
  assert.equal((await archivedServices.products.get("Admin Utama", "old")).archived, 1);
});

test("master list paginates, filters archived rows, and parameterizes literal search", async () => {
  const calls = [];
  const pool = { execute: async (sql, values) => { calls.push({ sql, values }); return sql.startsWith("SELECT COUNT") ? [[{ total: "4" }]] : [[{ id: "p1", stock: "2.000" }]]; } };
  const result = await createProductRepository(pool).list({ page: 2, limit: 2, search: "%_' OR 1=1", includeArchived: false, sortBy: "name", sortOrder: "DESC" });
  assert.equal(result.total, 4); assert.equal(result.rows[0].id, "p1");
  assert.ok(calls.every((call) => !call.sql.includes("%_' OR 1=1")));
  assert.deepEqual(calls[1].values, ["%_' OR 1=1", 2, 2]);
  assert.match(calls[1].sql, /ORDER BY p\.product_name DESC/);
});

test("master updates and archives retain historical records, archive checks references transactionally", async () => {
  const connCalls = [];
  const connection = {
    beginTransaction: async () => connCalls.push("begin"), commit: async () => connCalls.push("commit"), rollback: async () => connCalls.push("rollback"), release: () => connCalls.push("release"),
    execute: async (sql, params) => { connCalls.push(sql); if (sql.startsWith("SELECT id FROM products")) return [[{ id: params[0] }]]; if (sql.startsWith("SELECT (SELECT COUNT")) return [[{ total: 1 }]]; return [{ affectedRows: 1 }]; },
  };
  const poolCalls = [];
  const pool = { getConnection: async () => connection, execute: async (sql, params) => { poolCalls.push({ sql, params }); if (sql.startsWith("SELECT p.id")) return [[{ id: params[0], stock: "0.000" }]]; return [{ affectedRows: 1 }]; } };
  const repo = createProductRepository(pool);
  assert.equal(await repo.archive("p1"), false);
  assert.deepEqual(connCalls.slice(0, 2), ["begin", "SELECT id FROM products WHERE id = ? FOR UPDATE"]);
  assert.ok(connCalls.includes("rollback")); assert.ok(connCalls.includes("release"));
  await repo.update("p1", { name: "Nama baru" });
  assert.equal(poolCalls.some((call) => /UPDATE\s+(sale_items|purchase_items|sales|purchases)/i.test(call.sql)), false);
});

test("customer schema fields are mapped and customer code stays optional", async () => {
  const calls = [];
  const pool = { execute: async (sql, values) => { calls.push({ sql, values }); return sql.startsWith("INSERT") ? [{ affectedRows: 1 }] : [[{ id: "c1" }]]; } };
  const customer = await createMasterService({ products: emptyRepo(), customers: createCustomerRepository(pool), suppliers: emptyRepo() }).customers.create("Admin Utama", { name: "Pelanggan", email: "A@B.co", phone: "", address: "" });
  assert.equal(customer.id, "c1"); assert.equal(calls[0].values[1], null); assert.ok(calls[0].sql.includes("customer_code"));
});

test("master API applies role gates and standard response envelope", async (t) => {
  const services = servicesWith({ products: { ...emptyRepo(), list: async () => ({ rows: [{ id: "p1" }], total: 1 }) } });
  const controllers = Object.fromEntries(["products", "customers", "suppliers"].map((kind) => [kind, createMasterController(services, kind)]));
  let role = "Staf Gudang";
  const requireAuth = (req, _res, next) => { req.user = { role }; next(); };
  const app = express(); app.use(express.json()); app.use("/api/v1", createMasterRouter({ controllers, requireAuth }));
  const server = app.listen(0); await once(server, "listening"); t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  const list = await fetch(`${base}/products`); const payload = await list.json();
  assert.equal(list.status, 200); assert.equal(payload.success, true); assert.equal(payload.meta.totalItems, 1);
  const write = await fetch(`${base}/products`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
  assert.equal(write.status, 403);
  role = "Staf Keuangan";
  assert.equal((await fetch(`${base}/products`)).status, 403);
  assert.equal((await fetch(`${base}/customers`)).status, 403);
});
