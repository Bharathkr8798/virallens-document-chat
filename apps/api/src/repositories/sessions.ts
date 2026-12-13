import { pool } from "../db/pool.js";

export async function createSession(input: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  userAgent?: string;
  ipAddress?: string;
}): Promise<{ id: string }> {
  const result = await pool.query<{ id: string }>(
    `INSERT INTO sessions (user_id, token_hash, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [
      input.userId,
      input.tokenHash,
      input.expiresAt,
      input.userAgent ?? null,
      input.ipAddress ?? null,
    ],
  );
  return result.rows[0];
}

export async function findValidSession(tokenHash: string) {
  const result = await pool.query<{
    id: string;
    user_id: string;
    expires_at: Date;
  }>(
    `SELECT id, user_id, expires_at FROM sessions
     WHERE token_hash = $1 AND expires_at > NOW()`,
    [tokenHash],
  );
  return result.rows[0] ?? null;
}

export async function deleteSession(id: string): Promise<void> {
  await pool.query(`DELETE FROM sessions WHERE id = $1`, [id]);
}

export async function deleteUserSessions(userId: string): Promise<void> {
  await pool.query(`DELETE FROM sessions WHERE user_id = $1`, [userId]);
}

export async function listUserSessions(userId: string) {
  const result = await pool.query(
    `SELECT id, created_at, expires_at, user_agent, ip_address
     FROM sessions WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows;
}
