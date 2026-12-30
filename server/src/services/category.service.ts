import { pool } from "../db/db.js";
import { AppError } from "../utils/AppError.js";

const handleDuplicate = (error: unknown): never => {
  if ((error as { code?: string }).code === "23505") {
    throw new AppError(409, "Category already exists");
  }
  throw error;
};

export const listCategories = async () => {
  const result = await pool.query("SELECT id, name FROM categories ORDER BY name");
  return result.rows;
};

export const createCategory = async (name: string) => {
  const result = await pool
    .query("INSERT INTO categories (name) VALUES ($1) RETURNING id, name", [name])
    .catch(handleDuplicate);
  return result.rows[0];
};

export const renameCategory = async (id: string, name: string) => {
  const result = await pool
    .query("UPDATE categories SET name = $2 WHERE id = $1 RETURNING id, name", [id, name])
    .catch(handleDuplicate);

  if (!result.rows[0]) throw new AppError(404, "Category not found");
  return result.rows[0];
};

export const deleteCategory = async (id: string) => {
  const result = await pool.query("DELETE FROM categories WHERE id = $1", [id]);
  if (!result.rowCount) throw new AppError(404, "Category not found");
};