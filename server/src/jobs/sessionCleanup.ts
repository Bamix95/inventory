import { logger } from "../config/logger.js";
import { deleteExpiredSessions } from "../services/session.service.js";
import { deleteExpiredTokens } from "../services/token.service.js";

const ONE_DAY = 24 * 60 * 60 * 1000;

const cleanup = async () => {
  try {
    const sessions = await deleteExpiredSessions();
    const tokens = await deleteExpiredTokens();
    logger.info(`Removed ${sessions} expired sessions and ${tokens} expired links`);
  } catch (error) {
    logger.error(error, "Cleanup failed");
  }
};

export const startSessionCleanup = () => {
  void cleanup();
  setInterval(cleanup, ONE_DAY).unref();
};