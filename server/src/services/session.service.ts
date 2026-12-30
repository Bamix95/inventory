import { pool } from "../db/db.js";
import { AppError } from "../utils/AppError.js";
import { generateRefreshToken, hashToken } from "../utils/tokens.js";

export const createSession = async (userId: string) => {
  const token = generateRefreshToken();

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + INTERVAL '7 days')`,
    [userId, hashToken(token)]
  );

  return token;
};

export const rotateSession = async (token: string) => {
  const tokenHash = hashToken(token);

  const used = await pool.query(
    `UPDATE refresh_tokens SET revoked_at = now()
     WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()
     RETURNING user_id`,
    [tokenHash]
  );

  if (used.rows.length === 0) {
    // A token that was already used may have been stolen
    await pool.query(
      `DELETE FROM refresh_tokens WHERE user_id IN (
         SELECT user_id FROM refresh_tokens
         WHERE token_hash = $1 AND revoked_at IS NOT NULL
       )`,
      [tokenHash]
    );
    throw new AppError(401, "Session expired. Log in again.");
  }

  const userId: string = used.rows[0].user_id;

  return { userId, refreshToken: await createSession(userId) };
};

export const deleteSession = async (token: string) => {
  await pool.query("DELETE FROM refresh_tokens WHERE token_hash = $1", [hashToken(token)]);
};

export const deleteAllSessions = async (userId: string) => {
  await pool.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
};


export const deleteExpiredSessions = async () => {
  const result = await pool.query("DELETE FROM refresh_tokens WHERE expires_at < now()");
  return result.rowCount ?? 0;
};