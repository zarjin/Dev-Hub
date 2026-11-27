import { z } from "zod";

export const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Team name must be at least 2 characters")
    .max(100, "Team name must be at most 100 characters"),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be at most 1000 characters")
    .optional(),
});

export const updateTeamSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Team name must be at least 2 characters")
      .max(100, "Team name must be at most 100 characters")
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, "Description must be at most 1000 characters")
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

export const addTeamMemberSchema = z.object({
  teamId: z.string().trim().min(1, "Team ID is required"),
  userId: z.string().trim().min(1).optional(),
  role: z.enum(["LEADER", "MEMBER"]).optional().default("MEMBER"),
});

export const removeTeamMemberSchema = z.object({
  teamId: z.string().trim().min(1, "Team ID is required"),
  userId: z.string().trim().min(1).optional(),
});
