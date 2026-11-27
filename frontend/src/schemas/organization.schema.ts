import { z } from "zod";

export const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters")
    .max(100, "Organization name must be at most 100 characters"),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be at most 1000 characters")
    .optional(),
});

export const addOrganizationMemberSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
  role: z.enum(["OWNER", "ADMIN", "MEMBER"]),
});

export type OrganizationFormValues = z.infer<typeof organizationSchema>;
export type AddOrganizationMemberValues = z.infer<
  typeof addOrganizationMemberSchema
>;
