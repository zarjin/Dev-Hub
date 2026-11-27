import { z } from "zod";

export const createInvitationSchema = z.object({
  email: z.email("Invalid email address").trim().toLowerCase(),
  organizationId: z.string().trim().min(1, "Organization ID is required"),
  role: z.enum(["OWNER", "ADMIN", "MEMBER"]).optional().default("MEMBER"),
  expiresInDays: z
    .number()
    .int("Expiration days must be an integer")
    .min(1, "Expiration must be at least 1 day")
    .max(30, "Expiration cannot exceed 30 days")
    .optional()
    .default(7),
});
