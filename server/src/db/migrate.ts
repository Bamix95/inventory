import { pool } from "./db.js";
import { runMigrations } from "./runMigrations.js";

const client = await pool.connect();

try {
  await runMigrations(client);
  console.log("Database is up to date");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}