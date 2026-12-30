import { pino } from "pino";
import { env } from "./env.js";

export const logger = pino({
  level: env.nodeEnv === "production" ? "info" : "debug",
  redact: ["req.headers.cookie", "req.headers.authorization", 'res.headers["set-cookie"]'],
  ...(env.nodeEnv === "development" && {
    transport: { target: "pino-pretty" },
  }),
});