import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "@/schemas/auth.schema";
import { organizationSchema } from "@/schemas/organization.schema";
import { teamSchema } from "@/schemas/team.schema";
import {
  createInvitationSchema,
  taskFormSchema,
} from "@/schemas/workspace.schema";

describe("Frontend Zod schemas", () => {
  it("validates and normalizes login and registration inputs", () => {
    const loginResult = loginSchema.safeParse({
      email: "  Alice@Example.COM ",
      password: "Password123!",
    });
    expect(loginResult.success).toBe(true);
    if (loginResult.success) {
      expect(loginResult.data.email).toBe("alice@example.com");
    }

    const mismatch = registerSchema.safeParse({
      username: "alice",
      email: "alice@example.com",
      password: "Password123!",
      confirmPassword: "DifferentPassword",
    });
    expect(mismatch.success).toBe(false);
  });

  it("validates organization, team, task, and invitation forms", () => {
    expect(
      organizationSchema.safeParse({ name: "A" }).success,
    ).toBe(false);
    expect(
      organizationSchema.safeParse({ name: "Acme Corp" }).success,
    ).toBe(true);

    expect(
      teamSchema.safeParse({ name: "Core API" }).success,
    ).toBe(true);

    expect(
      taskFormSchema.safeParse({
        title: "Implement auth",
        status: "TODO",
        priority: "HIGH",
        teamId: "team_1",
      }).success,
    ).toBe(true);

    const inv = createInvitationSchema.safeParse({
      email: "DEV@Company.COM",
      organizationId: "org_1",
      role: "ADMIN",
      expiresInDays: 7,
    });
    expect(inv.success).toBe(true);
    if (inv.success) {
      expect(inv.data.email).toBe("dev@company.com");
    }
  });
});
