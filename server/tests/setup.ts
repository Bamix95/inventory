import { afterAll, beforeEach, vi } from "vitest";
import { pool } from "../src/db/db.js";

beforeEach(async () => {
  vi.clearAllMocks();
  await pool.query("TRUNCATE users CASCADE");
});

afterAll(async () => {
  await pool.end();
});