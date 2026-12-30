import type { PoolClient } from "pg";
import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { AppError } from "../utils/AppError.js";
import type { AdjustStockInput, ListMovementsInput } from "../validators/stock.schema.js";

type Movement = {
  productId: string;
  userId: string;
  type: "opening" | "restock" | "sale" | "void" | "damage" | "correction";
  change: number;
  balance: number;
  note?: string | undefined;
  saleId?: string | undefined;
};

export const recordMovement = async (client: PoolClient, movement: Movement) => {
  const { productId, userId, type, change, balance, note, saleId } = movement;

  await client.query(
    `INSERT INTO stock_movements (product_id, user_id, type, change, balance, note, sale_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [productId, userId, type, change, balance, note ?? null, saleId ?? null]
  );
};

export const adjustStock = async (productId: string, userId: string, input: AdjustStockInput) => {
  const change = input.type === "damage" ? -input.quantity : input.quantity;

  return withTransaction(async (client) => {
    const result = await client.query(
      `UPDATE products SET quantity = quantity + $2, updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL AND quantity + $2 >= 0
       RETURNING quantity`,
      [productId, change]
    );

    if (!result.rows[0]) {
      const existing = await client.query(
        "SELECT 1 FROM products WHERE id = $1 AND deleted_at IS NULL",
        [productId]
      );
      throw existing.rowCount
        ? new AppError(409, "Stock can't go below zero")
        : new AppError(404, "Product not found");
    }

    const balance: number = result.rows[0].quantity;
    await recordMovement(client, {
      productId,
      userId,
      type: input.type,
      change,
      balance,
      note: input.note,
    });

    return balance;
  });
};

export const listMovements = async (productId: string, { page, limit }: ListMovementsInput) => {
  const [items, count] = await Promise.all([
    pool.query(
      `SELECT m.id, m.type, m.change, m.balance, m.note,
              m.created_at AS "createdAt", u.name AS "user"
       FROM stock_movements m
       LEFT JOIN users u ON u.id = m.user_id
       WHERE m.product_id = $1
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
      [productId, limit, (page - 1) * limit]
    ),
    pool.query("SELECT COUNT(*)::int AS total FROM stock_movements WHERE product_id = $1", [
      productId,
    ]),
  ]);

  const total: number = count.rows[0].total;

  return { movements: items.rows, page, limit, total, totalPages: Math.ceil(total / limit) };
};