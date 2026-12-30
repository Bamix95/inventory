import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { generateRefreshToken as generateToken, hashToken } from "../utils/tokens.js";

export type TokenPurpose = "invite" | "reset";

const lifetimes: Record<TokenPurpose, string> = {
  invite: "48 hours",
  reset: "1 hour",
};

export const createUserToken = async (userId: string, purpose: TokenPurpose) => {
  const token = generateToken();

  // Only the newest link of each type should work
  await withTransaction(async (client) => {
    await client.query("DELETE FROM user_tokens WHERE user_id = $1 AND purpose = $2", [
      userId,
      purpose,
    ]);
    await client.query(
      `INSERT INTO user_tokens (user_id, token_hash, purpose, expires_at)
       VALUES ($1, $2, $3, now() + $4::interval)`,
      [userId, hashToken(token), purpose, lifetimes[purpose]]
    );
  });

  return token;
};

export const deleteExpiredTokens = async () => {
  const result = await pool.query("DELETE FROM user_tokens WHERE expires_at < now()");
  return result.rowCount ?? 0;
};