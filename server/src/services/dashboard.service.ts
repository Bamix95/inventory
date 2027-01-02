import { TIMEZONE } from "../config/constants.js";
import { pool } from "../db/db.js";

// Midnight in Lagos, $1 days ago counting today. $2 is the time zone.
const periodStart = `(((now() AT TIME ZONE $2)::date - ($1::int - 1))::timestamp AT TIME ZONE $2)`;

const money = (expression: string) => `COALESCE(${expression}, 0)::numeric(14,2)::text`;

export const getOverview = async (viewerId: string | null) => {
  const [today, counts, lowStock, categories] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS transactions, ${money("SUM(total)")} AS total
       FROM sales
       WHERE voided_at IS NULL AND created_at >= ${periodStart}
         AND ($3::uuid IS NULL OR sold_by = $3)`,
      [1, TIMEZONE, viewerId]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS products,
              COUNT(*) FILTER (WHERE quantity <= low_stock_level)::int AS "lowStock"
       FROM products WHERE deleted_at IS NULL`
    ),
    pool.query(
      `SELECT id, name, sku, quantity, low_stock_level AS "lowStockLevel"
       FROM products
       WHERE deleted_at IS NULL AND quantity <= low_stock_level
       ORDER BY quantity, name
       LIMIT 10`
    ),
    pool.query(
      `SELECT COALESCE(c.name, 'Uncategorised') AS category,
              COUNT(*)::int AS products, SUM(p.quantity)::int AS units
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.deleted_at IS NULL
       GROUP BY 1
       ORDER BY units DESC`
    ),
  ]);

  return {
    today: today.rows[0],
    counts: counts.rows[0],
    lowStock: lowStock.rows,
    stockByCategory: categories.rows,
  };
};

export const getAnalytics = async (days: number) => {
  const params = [days, TIMEZONE];
  const soldItems = `
    FROM sales s
    JOIN sale_items i ON i.sale_id = s.id
    WHERE s.voided_at IS NULL AND s.created_at >= ${periodStart}`;
  const revenue = money("SUM(i.quantity * i.unit_price)");
  const profit = money("SUM(i.quantity * (i.unit_price - i.unit_cost))");

  const [daily, totals, topProducts, payments, stockValue] = await Promise.all([
    // Includes days with no sales, so the chart has no gaps
    pool.query(
      `WITH days AS (
         SELECT generate_series(
           ((now() AT TIME ZONE $2)::date - ($1::int - 1))::timestamp,
           (now() AT TIME ZONE $2)::date::timestamp,
           INTERVAL '1 day'
         )::date AS day
       ), totals AS (
         SELECT (s.created_at AT TIME ZONE $2)::date AS day,
                SUM(i.quantity * i.unit_price) AS revenue,
                SUM(i.quantity * (i.unit_price - i.unit_cost)) AS profit,
                COUNT(DISTINCT s.id) AS transactions
         ${soldItems}
         GROUP BY 1
       )
       SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
              ${money("t.revenue")} AS revenue,
              ${money("t.profit")} AS profit,
              COALESCE(t.transactions, 0)::int AS transactions
       FROM days d
       LEFT JOIN totals t ON t.day = d.day
       ORDER BY d.day`,
      params
    ),
    pool.query(
      `SELECT ${revenue} AS revenue, ${profit} AS profit,
              COUNT(DISTINCT s.id)::int AS transactions
       ${soldItems}`,
      params
    ),
    pool.query(
      `SELECT i.product_id AS "productId", MAX(i.product_name) AS name,
              SUM(i.quantity)::int AS units, ${revenue} AS revenue
       ${soldItems}
       GROUP BY i.product_id
       ORDER BY units DESC
       LIMIT 5`,
      params
    ),
    pool.query(
      `SELECT payment_method AS method, COUNT(*)::int AS transactions,
              ${money("SUM(total)")} AS total
       FROM sales
       WHERE voided_at IS NULL AND created_at >= ${periodStart}
       GROUP BY payment_method`,
      params
    ),
    pool.query(
      `SELECT ${money("SUM(quantity * cost_price)")} AS cost,
              ${money("SUM(quantity * price)")} AS retail
       FROM products WHERE deleted_at IS NULL`
    ),
  ]);

  return {
    days,
    totals: totals.rows[0],
    daily: daily.rows,
    topProducts: topProducts.rows,
    paymentMethods: payments.rows,
    stockValue: stockValue.rows[0],
  };
};