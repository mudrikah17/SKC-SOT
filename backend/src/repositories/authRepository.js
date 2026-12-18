export function createAuthRepository(pool) {
  return {
    async findUserByEmail(email) {
      const [rows] = await pool.execute(
        "SELECT u.id, u.full_name AS name, u.email, u.role_code, r.role_name AS role, u.password_hash, u.is_active AS active FROM users u JOIN roles r ON r.role_code = u.role_code WHERE u.email = ? LIMIT 1",
        [email],
      );
      return rows[0] ?? null;
    },
    async createSession(id, userId, expiresAt) {
      await pool.execute("INSERT INTO auth_sessions (id, user_id, expires_at) VALUES (?, ?, ?)", [id, userId, expiresAt]);
    },
    async revokeSession(id, userId) {
      await pool.execute("UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP() WHERE id = ? AND user_id = ? AND revoked_at IS NULL", [id, userId]);
    },
    async findActiveIdentity(sessionId, userId) {
      const [rows] = await pool.execute(
        "SELECT u.id, u.full_name AS name, u.email, r.role_name AS role FROM auth_sessions s JOIN users u ON u.id = s.user_id JOIN roles r ON r.role_code = u.role_code WHERE s.id = ? AND s.user_id = ? AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP() AND u.is_active = TRUE LIMIT 1",
        [sessionId, userId],
      );
      return rows[0] ?? null;
    },
  };
}
