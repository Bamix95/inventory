import { z } from "zod";

export const email = z.string().trim().toLowerCase().pipe(z.email());
export const newPassword = z.string().min(8).max(72);

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different",
    path: ["newPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const setPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: newPassword,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;