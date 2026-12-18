const sortColumns = { code: "p.product_code", name: "p.product_name", unit: "p.unit_name", minimum: "p.minimum_stock", buyPrice: "p.buy_price", sellPrice: "p.sell_price", createdAt: "p.created_at" };
const projection = `p.id, p.product_code AS code, p.product_name AS name, p.unit_name AS unit, p.minimum_stock AS minimum, p.buy_price AS buyPrice, p.sell_price AS sellPrice, p.is_archived AS archived, COALESCE(stock.current_stock, 0) AS stock, p.created_at AS createdAt, p.updated_at AS updatedAt`;
const from = `FROM products p LEFT JOIN (SELECT product_id, SUM(quantity_delta) AS current_stock FROM inventory_movements GROUP BY product_id) stock ON stock.product_id = p.id`;
const mapRow = (row) => row ? { ...row, minimum: Number(row.minimum), buyPrice: Number(row.buyPrice), sellPrice: Number(row.sellPrice), stock: Number(row.stock) } : null;
export function createProductRepository(pool) {
  return {
    async list(f) {
      const where = []; const values = [];
      if (!f.includeArchived) where.push("p.is_archived = FALSE");
      if (f.search) { where.push("LOCATE(LOWER(?), LOWER(CONCAT_WS(' ', p.product_code, p.product_name, p.unit_name))) > 0"); values.push(f.search); }
      const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [count] = await pool.execute(`SELECT COUNT(*) AS total FROM products p ${clause}`, values);
      const [rows] = await pool.execute(`SELECT ${projection} ${from} ${clause} ORDER BY ${sortColumns[f.sortBy]} ${f.sortOrder}, p.id ASC LIMIT ? OFFSET ?`, [...values, f.limit, (f.page - 1) * f.limit]);
      return { rows: rows.map(mapRow), total: Number(count[0].total) };
    },
    async get(id) { const [rows] = await pool.execute(`SELECT ${projection} ${from} WHERE p.id = ? LIMIT 1`, [id]); return mapRow(rows[0]); },
    async create(x) {
      await pool.execute("INSERT INTO products (id, product_code, product_name, unit_name, minimum_stock, buy_price, sell_price) VALUES (?, ?, ?, ?, ?, ?, ?)", [x.id, x.code, x.name, x.unit, x.minimum, x.buyPrice, x.sellPrice]);
      return this.get(x.id);
    },
    async update(id, x) {
      const fields = { code: "product_code", name: "product_name", unit: "unit_name", minimum: "minimum_stock", buyPrice: "buy_price", sellPrice: "sell_price" };
      const sets = Object.keys(x).map((key) => `${fields[key]} = ?`);
      const [rows] = await pool.execute("SELECT id FROM products WHERE id = ?", [id]); if (!rows[0]) return null;
      await pool.execute(`UPDATE products SET ${sets.join(", ")} WHERE id = ?`, [...Object.values(x), id]);
      return this.get(id);
    },
    async archive(id) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [rows] = await conn.execute("SELECT id FROM products WHERE id = ? FOR UPDATE", [id]);
        if (!rows[0]) { await conn.rollback(); return null; }
        const [refs] = await conn.execute("SELECT (SELECT COUNT(*) FROM sale_items WHERE product_id = ?) + (SELECT COUNT(*) FROM purchase_items WHERE product_id = ?) AS total", [id, id]);
        if (Number(refs[0].total) > 0) { await conn.rollback(); return false; }
        await conn.execute("UPDATE products SET is_archived = TRUE WHERE id = ?", [id]);
        await conn.commit(); return this.get(id);
      } catch (error) { await conn.rollback(); throw error; } finally { conn.release(); }
    },
  };
}
