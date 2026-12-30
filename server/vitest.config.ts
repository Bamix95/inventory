import { parse } from "dotenv";
import { existsSync, readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

const testEnv = parse(readFileSync(".env.test"));
const devEnv = existsSync(".env") ? parse(readFileSync(".env")) : {};

// Tests wipe tables, so never allow the development database
if (!testEnv.DATABASE_URL || testEnv.DATABASE_URL === devEnv.DATABASE_URL) {
  throw new Error("Set a separate DATABASE_URL in .env.test");
}

export default defineConfig({
  test: {
    env: { ...testEnv, NODE_ENV: "test" },
    globalSetup: ["./tests/globalSetup.ts"],
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false,
    testTimeout: 90_000,
    hookTimeout: 90_000,
  },
});