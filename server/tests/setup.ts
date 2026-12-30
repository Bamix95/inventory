import { afterAll, beforeEach, vi } from "vitest";
import { pool } from "../src/db/db.js";

beforeEach(async () => {
  vi.clearAllMocks();
  await pool.query("TRUNCATE users, categories, products CASCADE");
});

afterAll(async () => {
  await pool.end();
});