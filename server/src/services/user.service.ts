import bcrypt from "bcryptjs";
import { logger } from "../config/logger.js";
import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { AppError } from "../utils/AppError.js";
import type {
  CreateAdminInput,
  CreateUserInput,
  UpdateUserInput,
} from "../validators/user.schema.js";
import { sendInviteEmail } from "./email.service.js";
import { createUserToken } from "./token.service.js";

const columns = `id, name, email, role, is_active AS "isActive"`;

const insertUser = async (
  name: string,
  email: string,
  role: string,
  passwordHash: string | null
) => {
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, role, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING ${columns}`,
      [name, email, role, passwordHash]
    );
    return result.rows[0];
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError(409, "Email is already registered");
    }
    throw error;
  }
};

const sendInvite = async (user: { id: string; name: string; email: string }) => {
  try {
    const token = await createUserToken(user.id, "invite");
    await sendInviteEmail(user.email, user.name, token);
    return true;
  } catch (error) {
    logger.error(error, "Invite email failed");
    return false;
  }
};

export const listUsers = async () => {
  const result = await pool.query(`SELECT ${columns} FROM users ORDER BY created_at DESC`);
  return result.rows;
};

export const createUser = async ({ name, email, role }: CreateUserInput) => {
  const user = await insertUser(name, email, role, null);
  return { user, inviteSent: await sendInvite(user) };
};

export const createAdminUser = async ({ name, email, password }: CreateAdminInput) =>
  insertUser(name, email, "admin", await bcrypt.hash(password, 12));

export const resendInvite = async (id: string) => {
  const result = await pool.query(
    "SELECT id, name, email FROM users WHERE id = $1 AND is_active AND password_hash IS NULL",
    [id]
  );

  if (!result.rows[0]) {
    throw new AppError(400, "This user has no pending invite");
  }

  if (!(await sendInvite(result.rows[0]))) {
    throw new AppError(502, "Could not send the email. Try again.");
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