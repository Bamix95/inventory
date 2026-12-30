import { pino } from "pino";
import { env } from "./env.js";

const levels: Record<string, string> = { production: "info", test: "silent" };

export const logger = pino({
  level: levels[env.nodeEnv] ?? "debug",
  redact: ["req.headers.cookie", "req.headers.authorization", 'res.headers["set-cookie"]'],
  ...(env.nodeEnv === "development" && {
    transport: { target: "pino-pretty" },
  }),
});