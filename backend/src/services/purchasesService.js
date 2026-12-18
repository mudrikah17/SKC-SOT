import { randomUUID } from "node:crypto";
import { HttpError } from "../utils/errors.js";

const admins = ["Admin Utama", "Admin Operasional"];
const readers = [...admins, "Staf Gudang", "Staf Keuangan", "Pimpinan"];
const dateIsValid = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value;
function error(status, code, message) { throw new HttpError(status, code, message); }
function requireRole(role, allowed) { if (!allowed.includes(role)) error(403,"FORBIDDEN","Peran tidak memiliki akses"); }
function validateDraft(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) error(400,"VALIDATION_ERROR","Body harus berupa objek JSON");
  if (Object.keys(input).some((key) => !["supplierId","date","lines"].includes(key))) error(400,"VALIDATION_ERROR","Field pembelian tidak dikenal");
  if (typeof input.supplierId !== "string" || !input.supplierId.trim()) error(400,"VALIDATION_ERROR","supplierId wajib diisi");
  if (!dateIsValid(input.date)) error(400,"VALIDATION_ERROR","Tanggal pembelian tidak valid");
  if (!Array.isArray(input.lines) || !input.lines.length || input.lines.length > 100) error(400,"VALIDATION_ERROR","Pembelian harus memiliki 1 sampai 100 baris");
  const seen = new Set();
  const lines = input.lines.map((line) => {
    if (!line || typeof line !== "object" || Array.isArray(line) || Object.keys(line).some((key) => !["productId","quantity","unitPrice"].includes(key))) error(400,"VALIDATION_ERROR","Format baris pembelian tidak valid");
    if (typeof line.productId !== "string" || !line.productId.trim()) error(400,"VALIDATION_ERROR","productId wajib diisi");
    const productId = line.productId.trim();
    if (seen.has(productId)) error(400,"DUPLICATE_PRODUCT","Produk yang sama hanya boleh muncul satu kali");
    seen.add(productId);
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0) error(400,"VALIDATION_ERROR","Jumlah harus bilangan bulat positif");
    if (!Number.isSafeInteger(line.unitPrice) || line.unitPrice < 0) error(400,"VALIDATION_ERROR","Harga beli harus bilangan bulat Rupiah non-negatif");
    return { productId, quantity: line.quantity, unitPrice: line.unitPrice, id: randomUUID() };
  });
  const total = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  if (!Number.isSafeInteger(total) || total <= 0) error(400,"VALIDATION_ERROR","Total pembelian harus Rupiah bulat dan lebih dari nol");
  return { supplierId: input.supplierId.trim(), date: input.date, lines, total };
}
function normalizeList(query) {
  const allowed = new Set(["page","limit","search","sortBy","sortOrder","status","from","to"]);
  if (Object.keys(query).some((key) => !allowed.has(key))) error(400,"VALIDATION_ERROR","Filter pembelian tidak dikenal");
  for (const key of ["page","limit"]) if (query[key] !== undefined && (typeof query[key] !== "string" || !/^\d+$/.test(query[key]))) error(400,"VALIDATION_ERROR",`${key} harus bilangan bulat`);
  const page = query.page === undefined ? 1 : Number(query.page); const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger((page - 1) * limit)) error(400,"VALIDATION_ERROR","page tidak valid");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) error(400,"VALIDATION_ERROR","limit harus antara 1 dan 100");
  const status = query.status;
  if (status !== undefined && !["draft","confirmed","cancelled"].includes(status)) error(400,"VALIDATION_ERROR","status pembelian tidak valid");
  for (const key of ["from","to"]) if (query[key] !== undefined && !dateIsValid(query[key])) error(400,"VALIDATION_ERROR",`Filter ${key} tidak valid`);
  if (query.from && query.to && query.from > query.to) error(400,"VALIDATION_ERROR","Rentang tanggal tidak valid");
  if (query.search !== undefined && (typeof query.search !== "string" || query.search.length > 100)) error(400,"VALIDATION_ERROR","search maksimal 100 karakter");
  if (query.sortBy !== undefined && !["date","number","total","status"].includes(query.sortBy)) error(400,"VALIDATION_ERROR","sortBy tidak diizinkan");
  if (query.sortOrder !== undefined && (typeof query.sortOrder !== "string" || !["asc","desc"].includes(query.sortOrder.toLowerCase()))) error(400,"VALIDATION_ERROR","sortOrder harus asc atau desc");
  return { page, limit, search: (query.search ?? "").trim(), sortBy: query.sortBy ?? "date", sortOrder: (query.sortOrder ?? "desc").toUpperCase(), status, from: query.from, to: query.to };
}
function itemLines(draft, products) {
  const byId = new Map(products.map((product) => [product.id, product]));
  return draft.lines.map((line) => {
    const product = byId.get(line.productId);
    if (!product || product.archived) error(409,"INACTIVE_PRODUCT","Produk tidak ditemukan atau sudah diarsipkan");
    return { id: line.id ?? randomUUID(), productId: product.id, productName: product.name, quantity: line.quantity, unitCost: line.unitPrice };
  });
}

export function createPurchasesService(repository) {
  return {
    async list(role, query) { requireRole(role, readers); const filter = normalizeList(query); const result = await repository.listPurchases(filter); return { data: result.rows, meta: { page: filter.page, limit: filter.limit, totalItems: result.total, totalPages: Math.ceil(result.total / filter.limit) } }; },
    async get(role, id) { requireRole(role, readers); const item = await repository.getPurchase(id); if (!item) error(404,"NOT_FOUND","Pembelian tidak ditemukan"); return item; },
    async create(role, input) {
      requireRole(role, admins); const draft = validateDraft(input);
      const id = randomUUID();
      await repository.transaction(async (tx) => {
        const supplier = await tx.lockSupplier(draft.supplierId);
        if (!supplier || supplier.archived) error(409,"INACTIVE_SUPPLIER","Pemasok tidak ditemukan atau sudah diarsipkan");
        const products = await tx.lockProducts(draft.lines.map((line) => line.productId));
        const lines = itemLines(draft, products);
        const number = await tx.allocatePurchaseNumber();
        await tx.insertPurchase({ id, number, supplierId: supplier.id, supplierName: supplier.name, date: draft.date, total: draft.total, lines });
      });
      return repository.getPurchase(id);
    },
    async update(role, id, input) {
      requireRole(role, admins); const draft = validateDraft(input);
      await repository.transaction(async (tx) => {
        const current = await tx.lockPurchase(id);
        if (!current) error(404,"NOT_FOUND","Pembelian tidak ditemukan");
        if (current.status !== "draft") error(409,"INVALID_STATE","Hanya draf pembelian yang dapat diubah");
        const supplier = await tx.lockSupplier(draft.supplierId);
        if (!supplier || supplier.archived) error(409,"INACTIVE_SUPPLIER","Pemasok tidak ditemukan atau sudah diarsipkan");
        const products = await tx.lockProducts(draft.lines.map((line) => line.productId));
        const lines = itemLines(draft, products);
        await tx.replaceDraft(id, { supplierId: supplier.id, supplierName: supplier.name, date: draft.date, total: draft.total, lines });
      });
      return repository.getPurchase(id);
    },
    async confirm(role, id) {
      requireRole(role, admins);
      await repository.transaction(async (tx) => {
        const purchase = await tx.lockPurchase(id);
        if (!purchase) error(404,"NOT_FOUND","Pembelian tidak ditemukan");
        if (purchase.status !== "draft") error(409,"INVALID_STATE","Hanya draf pembelian yang dapat dikonfirmasi");
        const supplier = await tx.lockSupplier(purchase.supplierId);
        if (!supplier || supplier.archived) error(409,"INACTIVE_SUPPLIER","Pemasok harus masih aktif");
        const products = await tx.lockProducts(purchase.lines.map((line) => line.productId));
        itemLines({ lines: purchase.lines.map((line) => ({ ...line, unitPrice: line.unitCost })) }, products);
        await tx.setPurchaseStatus(id,"confirmed");
      });
      return repository.getPurchase(id);
    },
    async cancel(role, id) {
      requireRole(role, admins);
      await repository.transaction(async (tx) => {
        const purchase = await tx.lockPurchase(id);
        if (!purchase) error(404,"NOT_FOUND","Pembelian tidak ditemukan");
        if (purchase.status === "cancelled") error(409,"INVALID_STATE","Pembelian sudah dibatalkan");
        if (await tx.hasPurchaseDependencies(id)) error(409,"PURCHASE_HAS_DEPENDENCIES","Pembelian yang memiliki penerimaan atau pembayaran tidak dapat dibatalkan");
        await tx.setPurchaseStatus(id,"cancelled");
      });
      return repository.getPurchase(id);
    },
  };
}
