import bcrypt from "bcryptjs";
import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { AppError } from "../utils/AppError.js";
import type { CreateUserInput, UpdateUserInput } from "../validators/user.schema.js";

const columns = `id, name, email, role, is_active AS "isActive"`;

export const listUsers = async () => {
  const result = await pool.query(`SELECT ${columns} FROM users ORDER BY created_at DESC`);
  return result.rows;
};

export const createUser = async ({ name, email, password, role }: CreateUserInput) => {
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING ${columns}`,
      [name, email, passwordHash, role]
    );

    return result.rows[0];
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError(409, "Email is already registered");
    }
    throw error;
  }
};

export const updateUser = async (id: string, { role, isActive }: UpdateUserInput) =>
  withTransaction(async (client) => {
    const result = await client.query(
      `UPDATE users
       SET role = COALESCE($2, role), is_active = COALESCE($3, is_active)
       WHERE id = $1
       RETURNING ${columns}`,
      [id, role ?? null, isActive ?? null]
    );

    if (!result.rows[0]) {
      throw new AppError(404, "User not found");
    }

    await client.query("DELETE FROM refresh_tokens WHERE user_id = $1", [id]);

    return result.rows[0];
  });