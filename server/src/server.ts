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

const shutdown = (signal: string) => {
  logger.info(`${signal} received, shutting down`);

  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));