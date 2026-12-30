import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "../types/express.js";

export const signAccessToken = (userId: string, role: Role) =>
  jwt.sign({ role }, env.jwtSecret, { subject: userId, expiresIn: "15m" });

export const verifyAccessToken = (token: string) => {
  const payload = jwt.verify(token, env.jwtSecret, {
    algorithms: ["HS256"],
  }) as jwt.JwtPayload;

  return { id: payload.sub as string, role: payload.role as Role };
};

export const generateRefreshToken = () => randomBytes(48).toString("hex");

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");