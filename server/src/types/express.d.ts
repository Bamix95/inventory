export type Role = "admin" | "staff";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
    }
  }
}