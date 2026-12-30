import { parse } from "dotenv";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { runMigrations } from "../src/db/runMigrations.js";

export default async function setup() {
  const testEnv = parse(await readFile(".env.test"));
  const client = new Client({
    connectionString: testEnv.DATABASE_URL,
    connectionTimeoutMillis: 20_000,
  });

  await client.connect();
  try {
    await runMigrations(client);
  } finally {
    await client.end();
  }
};