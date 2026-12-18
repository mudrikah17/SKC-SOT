import { randomUUID } from "node:crypto";
import { HttpError } from "../utils/errors.js";

const adminRoles = ["Admin Utama", "Admin Operasional"];
const readRoles = {
  products: [...adminRoles, "Staf Gudang", "Pimpinan"],
  customers: adminRoles,
  suppliers: adminRoles,
};
const definitions = {
  products: { fields: ["code", "name", "unit", "minimum", "buyPrice", "sellPrice"], required: ["code", "name", "unit", "minimum", "buyPrice", "sellPrice"] },
  customers: { fields: ["code", "name", "email", "phone", "address"], required: ["name", "email", "phone", "address"] },
  suppliers: { fields: ["name", "email", "phone", "address"], required: ["name", "email", "phone", "address"] },
};
const textLimits = { code: 60, name: 180, unit: 40, email: 190, phone: 50, address: 4000 };
const sortFields = {
  products: ["code", "name", "unit", "minimum", "buyPrice", "sellPrice", "createdAt"],
  customers: ["code", "name", "email", "phone", "createdAt"],
  suppliers: ["name", "email", "phone", "createdAt"],
};

function fail(message, status = 400, code = "VALIDATION_ERROR") { throw new HttpError(status, code, message); }
function authorize(role, kind, write = false) {
  if (!role || !(write ? adminRoles : readRoles[kind]).includes(role)) throw new HttpError(403, "FORBIDDEN", "Peran tidak memiliki akses");
}
function normalizeInput(kind, input, partial = false) {
  if (!input || typeof input !== "object" || Array.isArray(input)) fail("Body harus berupa objek JSON");
  const def = definitions[kind];
  const unexpected = Object.keys(input).filter((key) => !def.fields.includes(key));
  if (unexpected.length) fail(`Field tidak dikenal: ${unexpected.join(", ")}`);
  const result = {};
  for (const field of def.fields) {
    if (input[field] === undefined) { if (!partial && def.required.includes(field)) fail(`Field ${field} wajib diisi`); continue; }
    if (["minimum", "buyPrice", "sellPrice"].includes(field)) {
      const value = input[field];
      if (!Number.isSafeInteger(value) || value < 0) fail(`${field} harus bilangan bulat non-negatif`);
      result[field] = value;
    } else {
      if (typeof input[field] !== "string") fail(`${field} harus berupa teks`);
      const value = input[field].trim();
      if (field !== "address" && field !== "email" && field !== "phone" && field !== "code" && !value) fail(`${field} tidak boleh kosong`);
      if (value.length > (textLimits[field] ?? 180)) fail(`${field} terlalu panjang`);
      if (field === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) fail("Format email tidak valid");
      result[field] = field === "code" ? (value ? value.toUpperCase() : null) : field === "email" ? value.toLowerCase() : value;
    }
  }
  if (partial && !Object.keys(result).length) fail("Tidak ada perubahan");
  return result;
}
function normalizeQuery(kind, query = {}) {
  const allowed = new Set(["page", "limit", "search", "sortBy", "sortOrder", "includeArchived"]);
  if (Object.keys(query).some((key) => !allowed.has(key))) fail("Parameter filter tidak dikenal");
  if ([query.page, query.limit].some((v) => v !== undefined && (typeof v !== "string" || !/^\d+$/.test(v)))) fail("page dan limit harus bilangan bulat");
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isSafeInteger(page) || page < 1) fail("page harus bilangan bulat positif");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) fail("limit harus antara 1 dan 100");
  if (!Number.isSafeInteger((page - 1) * limit)) fail("page di luar batas");
  const search = query.search ?? "";
  if (typeof search !== "string" || search.length > 100) fail("search maksimal 100 karakter");
  if ([query.sortBy, query.sortOrder].some((v) => v !== undefined && typeof v !== "string")) fail("sortBy dan sortOrder harus berupa teks");
  const sortBy = query.sortBy ?? sortFields[kind][0];
  if (!sortFields[kind].includes(sortBy)) fail("sortBy tidak diizinkan");
  const sortOrder = (query.sortOrder ?? "asc").toLowerCase();
  if (!["asc", "desc"].includes(sortOrder)) fail("sortOrder harus asc atau desc");
  let includeArchived = false;
  if (query.includeArchived !== undefined) {
    if (!(["true", "false"].includes(query.includeArchived))) fail("includeArchived harus true atau false");
    includeArchived = query.includeArchived === "true";
  }
  return { page, limit, search: search.trim(), sortBy, sortOrder: sortOrder.toUpperCase(), includeArchived };
}
function mapDuplicate(error, kind, input) {
  if (error?.code !== "ER_DUP_ENTRY") throw error;
  const key = String(error.message ?? "");
  if (key.includes("name")) throw new HttpError(409, "DUPLICATE_NAME", "Nama sudah digunakan");
  if (kind === "products") throw new HttpError(409, "DUPLICATE_CODE", "Kode produk sudah digunakan");
  if (kind === "customers" && input.code) throw new HttpError(409, "DUPLICATE_CODE", "Kode pelanggan sudah digunakan");
  throw new HttpError(409, "DUPLICATE_NAME", "Nama sudah digunakan");
}

export function createMasterService(repositories) {
  return Object.fromEntries(Object.keys(definitions).map((kind) => {
    const repository = repositories[kind];
    return [kind, {
      async list(role, query) {
        authorize(role, kind);
        const filter = normalizeQuery(kind, query);
        if (filter.includeArchived && !adminRoles.includes(role)) throw new HttpError(403, "FORBIDDEN", "Peran tidak dapat melihat data arsip");
        const result = await repository.list(filter);
        return { data: result.rows, meta: { page: filter.page, limit: filter.limit, totalItems: result.total, totalPages: Math.ceil(result.total / filter.limit) } };
      },
      async get(role, id) {
        authorize(role, kind);
        const record = await repository.get(id);
        if (!record || (record.archived && !adminRoles.includes(role))) throw new HttpError(404, "NOT_FOUND", "Data tidak ditemukan");
        return record;
      },
      async create(role, input) {
        authorize(role, kind, true);
        const fields = normalizeInput(kind, input);
        try { return await repository.create({ id: randomUUID(), ...fields }); } catch (error) { mapDuplicate(error, kind, fields); }
      },
      async update(role, id, input) {
        authorize(role, kind, true);
        const fields = normalizeInput(kind, input, true);
        try {
          const item = await repository.update(id, fields);
          if (!item) throw new HttpError(404, "NOT_FOUND", "Data tidak ditemukan");
          return item;
        } catch (error) { mapDuplicate(error, kind, fields); }
      },
      async archive(role, id) {
        authorize(role, kind, true);
        const result = await repository.archive(id);
        if (result === null) throw new HttpError(404, "NOT_FOUND", "Data tidak ditemukan");
        if (result === false) throw new HttpError(409, "MASTER_IN_USE", "Data masih digunakan transaksi dan tidak dapat diarsipkan");
        return result;
      },
    }];
  }));
}
