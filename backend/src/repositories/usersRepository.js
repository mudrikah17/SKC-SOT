const roleCodes = new Map([["Admin Utama","admin_utama"],["Admin Operasional","admin_operasional"],["Staf Gudang","staf_gudang"],["Staf Keuangan","staf_keuangan"],["Pimpinan","pimpinan"]]);
const projection = "u.id, u.full_name AS name, u.email, r.role_name AS role, u.is_active AS active";
export function createUsersRepository(pool) {
  return {
    async list() { const [rows] = await pool.execute(`SELECT ${projection} FROM users u JOIN roles r ON r.role_code = u.role_code ORDER BY u.full_name, u.id`); return rows; },
    async get(id) { const [rows] = await pool.execute(`SELECT ${projection} FROM users u JOIN roles r ON r.role_code = u.role_code WHERE u.id = ? LIMIT 1`, [id]); return rows[0] ?? null; },
    async create({ id, name, email, role }) {
      const roleCode = roleCodes.get(role);
      await pool.execute("INSERT INTO users (id, full_name, email, role_code, password_hash, is_active) VALUES (?, ?, ?, ?, NULL, FALSE)", [id, name, email, roleCode]);
      return this.get(id);
    },
    async update(id, fields) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        if (fields.role !== undefined) await conn.execute("SELECT role_code FROM roles WHERE role_code = 'admin_utama' FOR UPDATE");
        const [currentRows] = await conn.execute("SELECT id, role_code, is_active FROM users WHERE id = ? FOR UPDATE", [id]);
        const current = currentRows[0];
        if (!current) { await conn.rollback(); return null; }
        const nextRole = fields.role === undefined ? current.role_code : roleCodes.get(fields.role);
        if (current.is_active && current.role_code === "admin_utama" && nextRole !== "admin_utama") {
          const [counts] = await conn.execute("SELECT COUNT(*) AS total FROM users WHERE role_code = 'admin_utama' AND is_active = TRUE");
          if (Number(counts[0].total) <= 1) { await conn.rollback(); return { conflict: "LAST_ACTIVE_ADMIN" }; }
        }
        const sets = []; const values = [];
        if (fields.name !== undefined) { sets.push("full_name = ?"); values.push(fields.name); }
        if (fields.email !== undefined) { sets.push("email = ?"); values.push(fields.email); }
        if (fields.role !== undefined) { sets.push("role_code = ?"); values.push(nextRole); }
        if (sets.length) await conn.execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, [...values, id]);
        await conn.commit();
        return this.get(id);
      } catch (error) { await conn.rollback(); throw error; }
      finally { conn.release(); }
    },
    async setActive(id, active) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.execute("SELECT role_code FROM roles WHERE role_code = 'admin_utama' FOR UPDATE");
        const [rows] = await conn.execute("SELECT role_code, is_active FROM users WHERE id = ? FOR UPDATE", [id]);
        const user = rows[0];
        if (!user) { await conn.rollback(); return null; }
        if (!active && user.is_active && user.role_code === "admin_utama") {
          const [counts] = await conn.execute("SELECT COUNT(*) AS total FROM users WHERE role_code = 'admin_utama' AND is_active = TRUE");
          if (Number(counts[0].total) <= 1) { await conn.rollback(); return { conflict: "LAST_ACTIVE_ADMIN" }; }
        }
        await conn.execute("UPDATE users SET is_active = ? WHERE id = ?", [active, id]);
        if (!active) await conn.execute("UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ? AND revoked_at IS NULL", [id]);
        await conn.commit();
        return this.get(id);
      } catch (error) { await conn.rollback(); throw error; }
      finally { conn.release(); }
    },
  };
}


