import { z } from "zod";
import { email, newPassword } from "./auth.schema.js";

const role = z.enum(["admin", "staff"]);
const name = z.string().trim().min(1).max(100);

export const createUserSchema = z.object({
  name,
  email,
  role: role.default("staff"),
});

export const createAdminSchema = z.object({ name, email, password: newPassword });

export const updateUserSchema = z
  .object({
    role: role.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: "Provide a role or isActive",
  });

export const userIdSchema = z.uuid();

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;