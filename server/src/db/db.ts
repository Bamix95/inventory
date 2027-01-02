import { Pool } from "pg";
import { env } from "../config/env.js";

export const pool = new Pool({
  connectionString: env.databaseUrl,
  connectionTimeoutMillis: 15_000,
  query_timeout: 15_000,
});

pool.on("error", (error) => {
  console.error("Database connection error", error);
});