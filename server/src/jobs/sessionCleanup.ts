import { logger } from "../config/logger.js";
import { deleteExpiredSessions } from "../services/session.service.js";

const ONE_DAY = 24 * 60 * 60 * 1000;

const cleanup = async () => {
  try {
    const count = await deleteExpiredSessions();
    logger.info(`Removed ${count} expired sessions`);
  } catch (error) {
    logger.error(error, "Session cleanup failed");
  }
};

export const startSessionCleanup = () => {
  void cleanup();
  setInterval(cleanup, ONE_DAY).unref();
};