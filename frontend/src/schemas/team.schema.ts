import { z } from "zod";

export const teamSchema = z.object({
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

export const addTeamMemberSchema = z.object({
  userId: z.string().trim().min(1, "Select a member"),
  role: z.enum(["LEADER", "MEMBER"]),
});

export type TeamFormValues = z.infer<typeof teamSchema>;
export type AddTeamMemberValues = z.infer<typeof addTeamMemberSchema>;
