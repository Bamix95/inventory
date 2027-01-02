import type { PoolClient } from "pg";
import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { AppError } from "../utils/AppError.js";
import type { CreateSaleInput, ListSalesInput } from "../validators/sale.schema.js";
import { recordMovement } from "./stock.service.js";

const select = `
  SELECT s.id, s.total, s.payment_method AS "paymentMethod",
         s.created_at AS "createdAt", s.voided_at AS "voidedAt",
         u.name AS "soldBy",
         json_agg(json_build_object(
           'productId', i.product_id,
           'name', i.product_name,
           'unitPrice', i.unit_price::text,
           'quantity', i.quantity
         ) ORDER BY i.product_name) AS items
  FROM sales s
  JOIN users u ON u.id = s.sold_by
  JOIN sale_items i ON i.sale_id = s.id`;

// viewerId limits results to one seller. null means all sales (admin).
export const getSale = async (id: string, viewerId: string | null) => {
  const result = await pool.query(
    `${select}
     WHERE s.id = $1 AND ($2::uuid IS NULL OR s.sold_by = $2)
     GROUP BY s.id, u.name`,
    [id, viewerId]
  );

  if (!result.rows[0]) throw new AppError(404, "Sale not found");
  return result.rows[0];
};

export const listSales = async ({ page, limit }: ListSalesInput, viewerId: string | null) => {
  const where = "WHERE ($1::uuid IS NULL OR s.sold_by = $1)";

  const [items, count] = await Promise.all([
    pool.query(
      `${select} ${where}
       GROUP BY s.id, u.name
       ORDER BY s.created_at DESC
       LIMIT $2 OFFSET $3`,
      [viewerId, limit, (page - 1) * limit]
    ),
    pool.query(`SELECT COUNT(*)::int AS total FROM sales s ${where}`, [viewerId]),
  ]);

  const total: number = count.rows[0].total;

  return { sales: items.rows, page, limit, total, totalPages: Math.ceil(total / limit) };
};

const takeStock = async (client: PoolClient, productId: string, quantity: number) => {
  // Checking and subtracting in one statement prevents overselling
  const result = await client.query(
    `UPDATE products SET quantity = quantity - $2, updated_at = now()
     WHERE id = $1 AND deleted_at IS NULL AND quantity >= $2
     RETURNING name, price, cost_price AS cost, quantity AS balance`,
    [productId, quantity]
  );

  if (result.rows[0]) return result.rows[0];

  const existing = await client.query(
    "SELECT name, quantity FROM products WHERE id = $1 AND deleted_at IS NULL",
    [productId]
  );
  const product = existing.rows[0];

  if (!product) throw new AppError(404, "Product not found");
  throw new AppError(409, `Not enough stock for ${product.name}. Only ${product.quantity} left.`);
};

export const createSale = async (userId: string, { items, paymentMethod }: CreateSaleInput) => {
  // A fixed order stops two sales from deadlocking each other
  const ordered = [...items].sort((a, b) => a.productId.localeCompare(b.productId));

  const saleId = await withTransaction(async (client) => {
    const sale = await client.query(
      "INSERT INTO sales (sold_by, payment_method) VALUES ($1, $2) RETURNING id",
      [userId, paymentMethod]
    );
    const id: string = sale.rows[0].id;

    for (const { productId, quantity } of ordered) {
      const product = await takeStock(client, productId, quantity);

      await client.query(
        `INSERT INTO sale_items
           (sale_id, product_id, product_name, unit_price, unit_cost, quantity)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, productId, product.name, product.price, product.cost, quantity]
      );
      await recordMovement(client, {
        productId,
        userId,
        saleId: id,
        type: "sale",
        change: -quantity,
        balance: product.balance,
      });
    }

    await client.query(
      `UPDATE sales
       SET total = (SELECT SUM(unit_price * quantity) FROM sale_items WHERE sale_id = $1)
       WHERE id = $1`,
      [id]
    );

    return id;
  });

  return getSale(saleId, null);
};

export const voidSale = async (id: string, adminId: string) => {
  await withTransaction(async (client) => {
    const voided = await client.query(
      `UPDATE sales SET voided_at = now(), voided_by = $2
       WHERE id = $1 AND voided_at IS NULL`,
      [id, adminId]
    );

    if (!voided.rowCount) {
      const existing = await client.query("SELECT 1 FROM sales WHERE id = $1", [id]);
      throw existing.rowCount
        ? new AppError(409, "Sale is already voided")
        : new AppError(404, "Sale not found");
    }

    const restored = await client.query(
      `UPDATE products p SET quantity = p.quantity + i.quantity, updated_at = now()
       FROM sale_items i
       WHERE i.sale_id = $1 AND p.id = i.product_id
       RETURNING p.id, p.quantity AS balance, i.quantity AS change`,
      [id]
    );

    for (const row of restored.rows) {
      await recordMovement(client, {
        productId: row.id,
        userId: adminId,
        saleId: id,
        type: "void",
        change: row.change,
        balance: row.balance,
      });
    }
  });

  return getSale(id, null);
};