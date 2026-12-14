import { z } from "zod";

export const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Password must be at most 72 bytes");

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().trim().max(254).email("Invalid email address"),
  password: newPasswordSchema,
  role: z.enum(["USER", "INSTRUCTOR"]).optional(),
  bio: z.string().max(500).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().max(254).email("Invalid email address"),
  password: z.string().min(1, "Password is required").max(4096),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().max(254).email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid password reset token"),
  password: newPasswordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: loginSchema.shape.password,
  password: newPasswordSchema,
});
