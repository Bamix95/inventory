import type { Request } from "express";

export const isMobile = (req: Request) => req.get("x-client") === "mobile";

// Mobile sends the token in the body, the web sends a cookie. Never mix them.
export const getRefreshToken = (req: Request): string | undefined => {
  const token = isMobile(req) ? req.body?.refreshToken : req.cookies?.refreshToken;
  return typeof token === "string" ? token : undefined;
};