import { pool } from "../db/db.js";
import { withTransaction } from "../db/transaction.js";
import { AppError } from "../utils/AppError.js";
import type {
  CreateProductInput,
  ListProductsInput,
  UpdateProductInput,
} from "../validators/product.schema.js";
import { recordMovement } from "./stock.service.js";
import { deleteImageIfUnused } from "./upload.service.js";

// Cost price is only selected for admins
const select = (showCost: boolean) => `
  SELECT p.id, p.name, p.sku, p.price, p.quantity,
         ${showCost ? 'p.cost_price AS "costPrice",' : ""}
         p.low_stock_level AS "lowStockLevel",
         p.category_id AS "categoryId", c.name AS "categoryName",
         p.image_url AS "imageUrl"
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id`;

// Only these column names can ever reach the UPDATE statement
const columns: Record<keyof UpdateProductInput, string> = {
  name: "name",
  sku: "sku",
  price: "price",
  costPrice: "cost_price",
  lowStockLevel: "low_stock_level",
  categoryId: "category_id",
  imageUrl: "image_url",
};

const handleDbError = (error: unknown): never => {
  const { code } = error as { code?: string };
  if (code === "23505") throw new AppError(409, "SKU is already in use");
  if (code === "23503") throw new AppError(400, "Category does not exist");
  throw error;
};

export const listProducts = async (
  { search, categoryId, lowStock, page, limit }: ListProductsInput,
  showCost: boolean
) => {
  const pattern = search ? `%${search.replace(/[\\%_]/g, "\\$&")}%` : null;
  const where = `
    WHERE p.deleted_at IS NULL
      AND ($1::text IS NULL OR p.name ILIKE $1 OR p.sku ILIKE $1)
      AND ($2::uuid IS NULL OR p.category_id = $2)
      AND (NOT $3::boolean OR p.quantity <= p.low_stock_level)`;
  const filters = [pattern, categoryId ?? null, lowStock === "true"];

  const [items, count] = await Promise.all([
    pool.query(`${select(showCost)} ${where} ORDER BY p.created_at DESC LIMIT $4 OFFSET $5`, [
      ...filters,
      limit,
      (page - 1) * limit,
    ]),
    pool.query(`SELECT COUNT(*)::int AS total FROM products p ${where}`, filters),
  ]);

  const total: number = count.rows[0].total;

  return { products: items.rows, page, limit, total, totalPages: Math.ceil(total / limit) };
};

export const getProduct = async (id: string, showCost: boolean) => {
  const result = await pool.query(
    `${select(showCost)} WHERE p.id = $1 AND p.deleted_at IS NULL`,
    [id]
  );

  if (!result.rows[0]) throw new AppError(404, "Product not found");
  return result.rows[0];
};

export const createProduct = async (
  input: CreateProductInput,
  userId: string,
  showCost: boolean
) => {
  const id = await withTransaction(async (client) => {
    const result = await client.query(
      `INSERT INTO products
         (name, sku, price, cost_price, quantity, low_stock_level, category_id, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        input.name,
        input.sku,
        input.price,
        input.costPrice,
        input.quantity,
        input.lowStockLevel,
        input.categoryId,
        input.imageUrl,
      ]
    );
    const productId: string = result.rows[0].id;

    if (input.quantity > 0) {
      await recordMovement(client, {
        productId,
        userId,
        type: "opening",
        change: input.quantity,
        balance: input.quantity,
      });
    }

    return productId;
  }).catch(handleDbError);

  return getProduct(id, showCost);
};

export const updateProduct = async (id: string, input: UpdateProductInput, showCost: boolean) => {
  const { imageUrl: oldImage } = await getProduct(id, false);
  const entries = Object.entries(input).filter(([, value]) => value !== undefined);
  const assignments = entries.map(
    ([key], index) => `${columns[key as keyof UpdateProductInput]} = $${index + 2}`
  );

  const result = await pool
    .query(
      `UPDATE products SET ${assignments.join(", ")}, updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL`,
      [id, ...entries.map(([, value]) => value)]
    )
    .catch(handleDbError);

  if (!result.rowCount) throw new AppError(404, "Product not found");

  if (oldImage && input.imageUrl !== undefined && input.imageUrl !== oldImage) {
    void deleteImageIfUnused(oldImage);
  }

  return getProduct(id, showCost);
};

export const deleteProduct = async (id: string) => {
  const { imageUrl } = await getProduct(id, false);

  await pool.query(
    "UPDATE products SET deleted_at = now(), image_url = NULL WHERE id = $1",
    [id]
  );

  if (imageUrl) void deleteImageIfUnused(imageUrl);
};