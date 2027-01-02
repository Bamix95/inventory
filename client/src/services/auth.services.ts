import { apiFetch } from "@/lib/api";
import type { LoginInput } from "@/validators/auth";

export function login(input: LoginInput) {
  return apiFetch("/auth/login", { method: "POST", body: input });
}