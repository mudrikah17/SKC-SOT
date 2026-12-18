import { randomUUID } from "node:crypto";
import { HttpError } from "../utils/errors.js";

const inventoryReaders = ["Admin Utama","Admin Operasional","Staf Gudang","Pimpinan"];
const movementTypes = ["opening_balance","purchase_receipt","sale","adjustment","cancellation"];
const validDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value;
function fail(status, code, message) { throw new HttpError(status,code,message); }
function roleAllowed(role, roles) { if (!roles.includes(role)) fail(403,"FORBIDDEN","Peran tidak memiliki akses"); }
function pageFilter(query, allowed, defaultSort) {
  if (Object.keys(query).some((key) => !allowed.includes(key))) fail(400,"VALIDATION_ERROR","Filter persediaan tidak dikenal");
  for (const key of ["page","limit"]) if (query[key] !== undefined && (typeof query[key] !== "string" || !/^\d+$/.test(query[key]))) fail(400,"VALIDATION_ERROR",`${key} harus bilangan bulat`);
  const page = query.page === undefined ? 1 : Number(query.page); const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger((page-1)*limit)) fail(400,"VALIDATION_ERROR","page tidak valid");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) fail(400,"VALIDATION_ERROR","limit harus antara 1 dan 100");
  return { page, limit, defaultSort };
}
function validateDateFilters(query) {
  for (const key of ["from","to"]) if (query[key] !== undefined && !validDate(query[key])) fail(400,"VALIDATION_ERROR",`Filter ${key} tidak valid`);
  if (query.from && query.to && query.from > query.to) fail(400,"VALIDATION_ERROR","Rentang tanggal tidak valid");
}

export function createInventoryService(repository) {
  return {
    async summary(role) { roleAllowed(role,inventoryReaders); return repository.inventorySummary(); },
    async movements(role, query) {
      roleAllowed(role,inventoryReaders);
      const filter = pageFilter(query,["page","limit","productId","from","to","type"]);
      validateDateFilters(query);
      if (query.productId !== undefined && (typeof query.productId !== "string" || query.productId.length > 80)) fail(400,"VALIDATION_ERROR","productId tidak valid");
      if (query.type !== undefined && !movementTypes.includes(query.type)) fail(400,"VALIDATION_ERROR","Jenis pergerakan stok tidak valid");
      const result = await repository.listMovements({ ...filter, productId: query.productId, from: query.from, to: query.to, type: query.type });
      return { data: result.rows, meta: { page: filter.page, limit: filter.limit, totalItems: result.total, totalPages: Math.ceil(result.total/filter.limit) } };
    },
    async card(role, productId, query) {
      roleAllowed(role,inventoryReaders);
      const filter = pageFilter(query,["page","limit"]);
      const result = await repository.stockCard(productId,filter);
      if (!result) fail(404,"NOT_FOUND","Produk tidak ditemukan");
      return { product: result.product, movements: result.movements, meta: { page: filter.page, limit: filter.limit, totalItems: result.total, totalPages: Math.ceil(result.total/filter.limit) } };
    },
    async receive(role, user, purchaseId, input) {
      if (role !== "Staf Gudang") fail(403,"FORBIDDEN","Hanya Staf Gudang yang dapat mencatat penerimaan fisik");
      if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => !["date","items"].includes(key))) fail(400,"VALIDATION_ERROR","Body penerimaan tidak valid");
      if (!validDate(input.date)) fail(400,"VALIDATION_ERROR","Tanggal penerimaan tidak valid");
      if (!Array.isArray(input.items) || !input.items.length || input.items.length > 100) fail(400,"VALIDATION_ERROR","Isi 1 sampai 100 baris penerimaan");
      const seen = new Set();
      const items = input.items.map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item) || Object.keys(item).some((key) => !["purchaseItemId","arrivedQuantity","damagedQuantity","note"].includes(key))) fail(400,"VALIDATION_ERROR","Baris penerimaan tidak valid");
        if (typeof item.purchaseItemId !== "string" || !item.purchaseItemId.trim() || seen.has(item.purchaseItemId)) fail(400,"VALIDATION_ERROR","purchaseItemId harus unik dan valid");
        seen.add(item.purchaseItemId);
        if (!Number.isSafeInteger(item.arrivedQuantity) || item.arrivedQuantity <= 0) fail(400,"VALIDATION_ERROR","Jumlah datang harus bilangan bulat positif");
        const damaged = item.damagedQuantity ?? 0;
        if (!Number.isSafeInteger(damaged) || damaged < 0 || damaged > item.arrivedQuantity) fail(400,"VALIDATION_ERROR","Jumlah rusak harus antara nol dan jumlah datang");
        if (item.note !== undefined && (typeof item.note !== "string" || item.note.length > 500)) fail(400,"VALIDATION_ERROR","Catatan penerimaan maksimal 500 karakter");
        if (damaged > 0 && !item.note?.trim()) fail(400,"DAMAGE_NOTE_REQUIRED","Catatan wajib diisi jika terdapat barang rusak");
        return { purchaseItemId: item.purchaseItemId.trim(), arrivedQuantity: item.arrivedQuantity, damagedQuantity: damaged, note: item.note?.trim() || null };
      });
      const receiptIds = [];
      await repository.transaction(async (tx) => {
        const purchase = await tx.lockPurchase(purchaseId);
        if (!purchase) fail(404,"NOT_FOUND","Pembelian tidak ditemukan");
        if (purchase.status !== "confirmed") fail(409,"INVALID_STATE","Penerimaan hanya dapat dicatat untuk pembelian terkonfirmasi");
        const lineById = new Map(purchase.lines.map((line) => [line.id,line]));
        const resolved = items.map((item) => {
          const line = lineById.get(item.purchaseItemId);
          if (!line) fail(400,"INVALID_PURCHASE_ITEM","Baris tidak termasuk dalam pembelian ini");
          if (item.arrivedQuantity > line.quantity-line.arrivedQuantity) fail(409,"OVER_RECEIPT","Jumlah datang melebihi sisa pesanan");
          if (!line.productId) fail(409,"INACTIVE_PRODUCT","Produk pada baris pembelian sudah tidak tersedia");
          return { ...item, line, saleableQuantity: item.arrivedQuantity-item.damagedQuantity };
        });
        const products = await tx.lockProducts([...new Set(resolved.map((item) => item.line.productId))]);
        const byId = new Map(products.map((product) => [product.id,product]));
        for (const item of resolved) if (!byId.has(item.line.productId) || byId.get(item.line.productId).archived) fail(409,"INACTIVE_PRODUCT","Produk harus masih aktif untuk menerima barang");
        for (const item of resolved) {
          const receiptId = randomUUID(); receiptIds.push(receiptId);
          await tx.insertReceipt({ id: receiptId, purchaseId, purchaseItemId: item.line.id, productId: item.line.productId, date: input.date, arrivedQuantity: item.arrivedQuantity, damagedQuantity: item.damagedQuantity, saleableQuantity: item.saleableQuantity, note: item.note, receiverId: user.id, receiverName: user.name, movementId: randomUUID(), reason: `Penerimaan layak jual ${purchase.number}` });
        }
      });
      return { purchase: await repository.getPurchase(purchaseId), receiptIds };
    },
    async adjust(role, input) {
      roleAllowed(role,["Admin Utama","Staf Gudang"]);
      if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => !["productId","date","quantity","reason"].includes(key))) fail(400,"VALIDATION_ERROR","Body penyesuaian tidak valid");
      if (typeof input.productId !== "string" || !input.productId.trim() || !validDate(input.date)) fail(400,"VALIDATION_ERROR","Produk dan tanggal yang valid wajib diisi");
      if (!Number.isSafeInteger(input.quantity) || input.quantity === 0) fail(400,"VALIDATION_ERROR","Jumlah penyesuaian harus bilangan bulat bukan nol");
      if (typeof input.reason !== "string" || input.reason.trim().length < 3 || input.reason.trim().length > 255) fail(400,"VALIDATION_ERROR","Alasan wajib diisi (3–255 karakter)");
      const movementId = randomUUID();
      await repository.transaction(async (tx) => {
        const [product] = await tx.lockProducts([input.productId.trim()]);
        if (!product || product.archived) fail(409,"INACTIVE_PRODUCT","Produk aktif wajib dipilih");
        const stock = await tx.stock(product.id);
        if (!Number.isFinite(stock) || stock+input.quantity < 0) fail(409,"NEGATIVE_STOCK","Stok tidak boleh negatif");
        await tx.insertAdjustment({ id: movementId, productId: product.id, date: input.date, quantity: input.quantity, reason: input.reason.trim() });
      });
      return { id: movementId, productId: input.productId, date: input.date, type: "adjustment", quantity: input.quantity, reason: input.reason.trim() };
    },
  };
}
