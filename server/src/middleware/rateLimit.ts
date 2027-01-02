import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const createLimiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.nodeEnv === "test",
    message: { message: "Too many requests. Try again later." },
  });

export const apiLimiter = createLimiter(300);
export const authLimiter = createLimiter(20);