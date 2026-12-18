const sortColumns = { code: "c.customer_code", name: "c.customer_name", email: "c.email", phone: "c.phone", createdAt: "c.created_at" };
const projection = "c.id, c.customer_code AS code, c.customer_name AS name, c.email, c.phone, c.address, c.is_archived AS archived, c.created_at AS createdAt, c.updated_at AS updatedAt";
export function createCustomerRepository(pool) {
  return {
    async list(f) {
      const where = []; const values = [];
      if (!f.includeArchived) where.push("c.is_archived = FALSE");
      if (f.search) { where.push("LOCATE(LOWER(?), LOWER(CONCAT_WS(' ', c.customer_code, c.customer_name, c.email, c.phone, c.address))) > 0"); values.push(f.search); }
      const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [count] = await pool.execute(`SELECT COUNT(*) AS total FROM customers c ${clause}`, values);
      const [rows] = await pool.execute(`SELECT ${projection} FROM customers c ${clause} ORDER BY ${sortColumns[f.sortBy]} ${f.sortOrder}, c.id ASC LIMIT ? OFFSET ?`, [...values, f.limit, (f.page - 1) * f.limit]);
      return { rows, total: Number(count[0].total) };
    },
    async get(id) { const [rows] = await pool.execute(`SELECT ${projection} FROM customers c WHERE c.id = ? LIMIT 1`, [id]); return rows[0] ?? null; },
    async create(x) {
      await pool.execute("INSERT INTO customers (id, customer_code, customer_name, email, phone, address) VALUES (?, ?, ?, ?, ?, ?)", [x.id, x.code ?? null, x.name, x.email, x.phone, x.address]); return this.get(x.id);
    },
    async update(id, x) {
      const fields = { code: "customer_code", name: "customer_name", email: "email", phone: "phone", address: "address" };
      const sets = Object.keys(x).map((key) => `${fields[key]} = ?`);
      const [rows] = await pool.execute("SELECT id FROM customers WHERE id = ?", [id]); if (!rows[0]) return null;
      await pool.execute(`UPDATE customers SET ${sets.join(", ")} WHERE id = ?`, [...Object.values(x), id]);
      return this.get(id);
    },
    async archive(id) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [rows] = await conn.execute("SELECT id FROM customers WHERE id = ? FOR UPDATE", [id]); if (!rows[0]) { await conn.rollback(); return null; }
        const [refs] = await conn.execute("SELECT COUNT(*) AS total FROM sales WHERE customer_id = ? OR (customer_id IS NULL AND LOWER(customer_name_snapshot) = LOWER((SELECT customer_name FROM customers WHERE id = ?)))", [id, id]); if (Number(refs[0].total)) { await conn.rollback(); return false; }
        await conn.execute("UPDATE customers SET is_archived = TRUE WHERE id = ?", [id]); await conn.commit(); return this.get(id);
      } catch (error) { await conn.rollback(); throw error; } finally { conn.release(); }
    },
  };
}
