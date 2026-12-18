const sortColumns = { name: "s.supplier_name", email: "s.email", phone: "s.phone", createdAt: "s.created_at" };
const projection = "s.id, s.supplier_name AS name, s.email, s.phone, s.address, s.is_archived AS archived, s.created_at AS createdAt, s.updated_at AS updatedAt";
export function createSupplierRepository(pool) {
  return {
    async list(f) {
      const where = []; const values = [];
      if (!f.includeArchived) where.push("s.is_archived = FALSE");
      if (f.search) { where.push("LOCATE(LOWER(?), LOWER(CONCAT_WS(' ', s.supplier_name, s.email, s.phone, s.address))) > 0"); values.push(f.search); }
      const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [count] = await pool.execute(`SELECT COUNT(*) AS total FROM suppliers s ${clause}`, values);
      const [rows] = await pool.execute(`SELECT ${projection} FROM suppliers s ${clause} ORDER BY ${sortColumns[f.sortBy]} ${f.sortOrder}, s.id ASC LIMIT ? OFFSET ?`, [...values, f.limit, (f.page - 1) * f.limit]);
      return { rows, total: Number(count[0].total) };
    },
    async get(id) { const [rows] = await pool.execute(`SELECT ${projection} FROM suppliers s WHERE s.id = ? LIMIT 1`, [id]); return rows[0] ?? null; },
    async create(x) {
      await pool.execute("INSERT INTO suppliers (id, supplier_name, email, phone, address) VALUES (?, ?, ?, ?, ?)", [x.id, x.name, x.email, x.phone, x.address]); return this.get(x.id);
    },
    async update(id, x) {
      const fields = { name: "supplier_name", email: "email", phone: "phone", address: "address" };
      const sets = Object.keys(x).map((key) => `${fields[key]} = ?`);
      const [rows] = await pool.execute("SELECT id FROM suppliers WHERE id = ?", [id]); if (!rows[0]) return null;
      await pool.execute(`UPDATE suppliers SET ${sets.join(", ")} WHERE id = ?`, [...Object.values(x), id]); return this.get(id);
    },
    async archive(id) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [rows] = await conn.execute("SELECT id FROM suppliers WHERE id = ? FOR UPDATE", [id]); if (!rows[0]) { await conn.rollback(); return null; }
        const [refs] = await conn.execute("SELECT COUNT(*) AS total FROM purchases WHERE supplier_id = ?", [id]); if (Number(refs[0].total)) { await conn.rollback(); return false; }
        await conn.execute("UPDATE suppliers SET is_archived = TRUE WHERE id = ?", [id]); await conn.commit(); return this.get(id);
      } catch (error) { await conn.rollback(); throw error; } finally { conn.release(); }
    },
  };
}
