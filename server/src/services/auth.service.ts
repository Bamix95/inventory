import bcrypt from "bcryptjs";
import { logger } from "../config/logger.js";
import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { AppError } from "../utils/AppError.js";
import { hashToken } from "../utils/tokens.js";
import type { ChangePasswordInput, LoginInput } from "../validators/auth.schema.js";
import { sendResetEmail } from "./email.service.js";
import { createUserToken, type TokenPurpose } from "./token.service.js";


const dummyHash = bcrypt.hashSync("dummy-password", 12);

export const verifyCredentials = async ({ email, password }: LoginInput) => {
  const result = await pool.query(
    "SELECT id, name, email, role, is_active, password_hash FROM users WHERE email = $1",
    [email]
  );

  const row = result.rows[0];
  const matches = await bcrypt.compare(password, row?.password_hash ?? dummyHash);

  if (!row?.password_hash || !matches || !row.is_active) {
    throw new AppError(401, "Invalid email or password");
  }

  const { password_hash: _, is_active: __, ...user } = row;
  return user;
};

export const findUserById = async (id: string) => {
  const result = await pool.query(
    "SELECT id, name, email, role FROM users WHERE id = $1 AND is_active",
    [id]
  );

  if (!result.rows[0]) {
    throw new AppError(401, "Not authenticated");
  }

  return result.rows[0];
};

export const updateName = async (id: string, name: string) => {
  const result = await pool.query(
    `UPDATE users SET name = $2 WHERE id = $1 AND is_active
     RETURNING id, name, email, role`,
    [id, name]
  );

  if (!result.rows[0]) {
    throw new AppError(401, "Not authenticated");
  }

  return result.rows[0];
};

export const updatePassword = async (
  userId: string,
  { currentPassword, newPassword }: ChangePasswordInput
) => {
  const result = await pool.query("SELECT password_hash FROM users WHERE id = $1", [userId]);
  const hash = result.rows[0]?.password_hash;

  if (!hash || !(await bcrypt.compare(currentPassword, hash))) {
    throw new AppError(400, "Current password is incorrect");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await withTransaction(async (client) => {
    await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, userId]);
    await client.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
  });
};

export const requestPasswordReset = async (email: string) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email FROM users WHERE email = $1 AND is_active",
      [email]
    );
    const user = result.rows[0];
    if (!user) return;

    const token = await createUserToken(user.id, "reset");
    await sendResetEmail(user.email, user.name, token);
  } catch (error) {
    logger.error(error, "Password reset email failed");
  }
};

export const setPasswordWithToken = async (
  token: string,
  purpose: TokenPurpose,
  password: string
) => {
  const passwordHash = await bcrypt.hash(password, 12);
  const invalid = new AppError(400, "This link is invalid or has expired");

  await withTransaction(async (client) => {
    const used = await client.query(
      `DELETE FROM user_tokens
       WHERE token_hash = $1 AND purpose = $2 AND expires_at > now()
       RETURNING user_id`,
      [hashToken(token), purpose]
    );
    if (!used.rows[0]) throw invalid;

    const userId = used.rows[0].user_id;
    const updated = await client.query(
      `UPDATE users
       SET password_hash = $1, email_verified_at = COALESCE(email_verified_at, now())
       WHERE id = $2 AND is_active`,
      [passwordHash, userId]
    );
    if (!updated.rowCount) throw invalid;

    await client.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
  });
};