import bcrypt from "bcryptjs";
import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { AppError } from "../utils/AppError.js";
import type { ChangePasswordInput, LoginInput } from "../validators/auth.schema.js";


const dummyHash = bcrypt.hashSync("dummy-password", 12);

export const verifyCredentials = async ({ email, password }: LoginInput) => {
  const result = await pool.query(
    "SELECT id, name, email, role, is_active, password_hash FROM users WHERE email = $1",
    [email]
  );

  const row = result.rows[0];
  const matches = await bcrypt.compare(password, row?.password_hash ?? dummyHash);

  if (!row || !matches || !row.is_active) {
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

export const updatePassword = async (
  userId: string,
  { currentPassword, newPassword }: ChangePasswordInput
) => {
  const result = await pool.query("SELECT password_hash FROM users WHERE id = $1", [userId]);
  const row = result.rows[0];

  if (!row || !(await bcrypt.compare(currentPassword, row.password_hash))) {
    throw new AppError(400, "Current password is incorrect");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await withTransaction(async (client) => {
    await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, userId]);
    await client.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
  });
};