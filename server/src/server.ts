import app from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { pool } from "./db/db.js";
import { startSessionCleanup } from "./jobs/sessionCleanup.js";

const server = app.listen(env.port, (error) => {
  if (error) throw error;
  logger.info(`Server running on http://localhost:${env.port}`);
  startSessionCleanup();
});

const shutdown = (reason: string, exitCode = 0) => {
  logger.info(`${reason}, shutting down`);

  // Don't hang forever if a request never finishes
  setTimeout(() => process.exit(1), 10_000).unref();

  server.close(async () => {
    await pool.end();
    process.exit(exitCode);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (error) => {
  logger.error(error, "Unhandled rejection");
  shutdown("Unhandled rejection", 1);
});

process.on("uncaughtException", (error) => {
  logger.fatal(error, "Uncaught exception");
  shutdown("Uncaught exception", 1);
});