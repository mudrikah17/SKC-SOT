import { randomUUID } from "node:crypto";
import { HttpError } from "../utils/errors.js";
const roles = new Set(["Admin Utama","Admin Operasional","Staf Gudang","Staf Keuangan","Pimpinan"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function normalizedUserInput(input, partial = false) {
  const fields = {};
  if (!partial || input.name !== undefined) {
    if (typeof input.name !== "string" || input.name.trim().length < 2 || input.name.trim().length > 160) throw new HttpError(400,"VALIDATION_ERROR","Nama harus 2 sampai 160 karakter");
    fields.name = input.name.trim();
  }
  if (!partial || input.email !== undefined) {
    if (typeof input.email !== "string" || !emailPattern.test(input.email.trim()) || input.email.trim().length > 190) throw new HttpError(400,"VALIDATION_ERROR","Email tidak valid");
    fields.email = input.email.trim().toLowerCase();
  }
  if (!partial || input.role !== undefined) {
    if (typeof input.role !== "string" || !roles.has(input.role)) throw new HttpError(400,"VALIDATION_ERROR","Peran tidak valid");
    fields.role = input.role;
  }
  return fields;
}
export function createUsersService(repository) {
  return {
    list: () => repository.list(),
    async get(id) { const user = await repository.get(id); if (!user) throw new HttpError(404,"NOT_FOUND","Pengguna tidak ditemukan"); return user; },
    async create(input) {
      const fields = normalizedUserInput(input);
      try { return await repository.create({ id: randomUUID(), ...fields }); }
      catch(error) { if (error?.code === "ER_DUP_ENTRY") throw new HttpError(409,"DUPLICATE_EMAIL","Email sudah digunakan"); throw error; }
    },
    async update(id,input) {
      const fields = normalizedUserInput(input,true);
      if (!Object.keys(fields).length) throw new HttpError(400,"VALIDATION_ERROR","Tidak ada perubahan pengguna");
      try {
        const result = await repository.update(id,fields);
        if (!result) throw new HttpError(404,"NOT_FOUND","Pengguna tidak ditemukan");
        if (result.conflict) throw new HttpError(409,result.conflict,"Admin Utama aktif terakhir tidak dapat diturunkan perannya");
        return result;
      } catch(error) { if (error?.code === "ER_DUP_ENTRY") throw new HttpError(409,"DUPLICATE_EMAIL","Email sudah digunakan"); throw error; }
    },
    async setActive(id,active) {
      const result = await repository.setActive(id,active);
      if (!result) throw new HttpError(404,"NOT_FOUND","Pengguna tidak ditemukan");
      if (result.conflict) throw new HttpError(409,result.conflict,"Admin Utama aktif terakhir tidak dapat dinonaktifkan");
      return result;
    },
  };
}
