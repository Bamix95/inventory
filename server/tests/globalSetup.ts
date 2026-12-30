import { parse } from "dotenv";
import { readFile } from "node:fs/promises";
import { Client } from "pg";

export default async function setup() {
  const testEnv = parse(await readFile(".env.test"));
  const schema = await readFile(new URL("../src/db/schema.sql", import.meta.url), "utf8");

  const client = new Client({
    connectionString: testEnv.DATABASE_URL,
    connectionTimeoutMillis: 20_000,
  });

  await client.connect();
  try {
    await client.query(schema);
  } finally {
    await client.end();
  }
}