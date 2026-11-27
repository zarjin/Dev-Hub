import { z } from "zod";

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title is required")
    .max(200, "Task title must be at most 200 characters"),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be at most 5000 characters")
    .optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE", "BLOCKED"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  teamId: z.string().trim().min(1, "Team is required"),
  assigneeId: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
});

export const createInvitationSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Invalid email address")),
  organizationId: z.string().trim().min(1, "Organization is required"),
  role: z.enum(["OWNER", "ADMIN", "MEMBER"]),
  expiresInDays: z
    .number({ error: "Enter a whole number of days" })
    .int("Expiration days must be an integer")
    .min(1, "Minimum 1 day")
    .max(30, "Maximum 30 days"),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
export type CreateInvitationValues = z.infer<typeof createInvitationSchema>;
