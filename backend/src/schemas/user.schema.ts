import { z } from "zod";

export const updateProfileSchema = z
  .object({
    fullname: z
      .string()
      .trim()
      .max(100, "Full name must be at most 100 characters")
      .nullable()
      .optional(),
    username: z
      .string()
      .trim()
      .min(2, "Username must be at least 2 characters")
      .max(50, "Username must be at most 50 characters")
      .optional(),
    email: z.email("Invalid email address").trim().toLowerCase().optional(),
    role: z
      .enum([
        "DEVELOPER",
        "DESIGNER",
        "BACKEND_DEVELOPER",
        "FRONTEND_DEVELOPER",
        "FULLSTACK_DEVELOPER",
      ])
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Current password is required")
    .max(128, "Password must be at most 128 characters"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128, "New password must be at most 128 characters"),
});

export const deleteAccountSchema = z.object({
  password: z
    .string()
    .min(1, "Password is required to delete account")
    .max(128, "Password must be at most 128 characters"),
});
