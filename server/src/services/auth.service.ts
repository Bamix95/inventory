import bcrypt from "bcryptjs";
import { pool } from "../db/db.js";
import { AppError } from "../utils/AppError.js";
import type { LoginInput, RegisterInput } from "../validators/auth.schema.js";

const dummyHash = bcrypt.hashSync("dummy-password", 12);

export const createUser = async ({ name, email, password }: RegisterInput) => {
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );

    return result.rows[0];
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError(409, "Email is already registered");
    }
    throw error;
  }
};

export const verifyCredentials = async ({ email, password }: LoginInput) => {
  const result = await pool.query(
    "SELECT id, name, email, role, password_hash FROM users WHERE email = $1",
    [email]
  );

  const row = result.rows[0];
  const matches = await bcrypt.compare(password, row?.password_hash ?? dummyHash);

  if (!row || !matches) {
    throw new AppError(401, "Invalid email or password");
  }

  const { password_hash: _, ...user } = row;
  return user;
};

export const findUserById = async (id: string) => {
  const result = await pool.query(
    "SELECT id, name, email, role FROM users WHERE id = $1",
    [id]
  );

  if (!result.rows[0]) {
    throw new AppError(401, "Not authenticated");
  }

  return result.rows[0];
};