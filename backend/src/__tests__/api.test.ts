import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

interface MockUser {
  id: string;
  fullname: string | null;
  email: string;
  username: string;
  password: string;
  role: "DEVELOPER" | "DESIGNER" | "BACKEND_DEVELOPER" | "FRONTEND_DEVELOPER" | "FULLSTACK_DEVELOPER";
  createdAt: Date;
  updatedAt: Date;
}

interface MockOrganization {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface MockOrganizationMember {
  id: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  userId: string;
  organizationId: string;
  joinedAt: Date;
}

interface MockTeam {
  id: string;
  name: string;
  description: string | null;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}

interface MockTeamMember {
  id: string;
  role: "LEADER" | "MEMBER";
  userId: string;
  teamId: string;
  joinedAt: Date;
}

interface MockTask {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" | "BLOCKED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  teamId: string;
  assigneeId: string | null;
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface MockInvitation {
  id: string;
  email: string;
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
  role: "OWNER" | "ADMIN" | "MEMBER";
  organizationId: string;
  senderId: string;
  expiresAt: Date;
  createdAt: Date;
}

const store = {
  users: [] as MockUser[],
  organizations: [] as MockOrganization[],
  organizationMembers: [] as MockOrganizationMember[],
  teams: [] as MockTeam[],
  teamMembers: [] as MockTeamMember[],
  tasks: [] as MockTask[],
  invitations: [] as MockInvitation[],
  seq: 0,
};

const nextId = (prefix: string) => `${prefix}_${++store.seq}`;

const projectFields = <T extends Record<string, any>>(
  obj: T,
  select?: Record<string, boolean>,
) => {
  if (!select) return { ...obj };
  const result: Record<string, any> = {};
  for (const [key, enabled] of Object.entries(select)) {
    if (enabled && key in obj) {
      result[key] = obj[key];
    }
  }
  return result;
};

const mockPrisma: any = {
  user: {
    findFirst: vi.fn(async ({ where, select }: any) => {
      const found = store.users.find((u) => {
        if (where?.id?.not && u.id === where.id.not) {
          return false;
        }
        if (where?.OR) {
          return where.OR.some(
            (clause: any) =>
              (clause.email && u.email === clause.email) ||
              (clause.username && u.username === clause.username),
          );
        }
        return true;
      });
      return found ? projectFields(found, select) : null;
    }),
    findMany: vi.fn(async ({ where, select, take }: any) => {
      const list = store.users.filter((u) => {
        if (where?.OR) {
          return where.OR.some((clause: any) => {
            if (clause.username?.contains) {
              return u.username
                .toLowerCase()
                .includes(clause.username.contains.toLowerCase());
            }
            if (clause.email?.contains) {
              return u.email
                .toLowerCase()
                .includes(clause.email.contains.toLowerCase());
            }
            if (clause.fullname?.contains) {
              return (u.fullname ?? "")
                .toLowerCase()
                .includes(clause.fullname.contains.toLowerCase());
            }
            return false;
          });
        }
        return true;
      });
      return list.slice(0, take ?? list.length).map((u) => projectFields(u, select));
    }),
    findUnique: vi.fn(async ({ where, select }: any) => {
      const found = store.users.find(
        (u) =>
          (where?.id && u.id === where.id) ||
          (where?.email && u.email === where.email) ||
          (where?.username && u.username === where.username),
      );
      return found ? projectFields(found, select) : null;
    }),
    create: vi.fn(async ({ data, select }: any) => {
      if (store.users.some((u) => u.email === data.email || u.username === data.username)) {
        throw Object.assign(new Error("Unique violation"), { code: "P2002" });
      }
      const now = new Date();
      const user: MockUser = {
        id: nextId("usr"),
        fullname: data.fullname ?? null,
        email: data.email,
        username: data.username,
        password: data.password,
        role: data.role ?? "DEVELOPER",
        createdAt: now,
        updatedAt: now,
      };
      store.users.push(user);
      return projectFields(user, select);
    }),
    update: vi.fn(async ({ where, data, select }: any) => {
      const user = store.users.find((u) => u.id === where.id);
      if (!user) throw Object.assign(new Error("Not found"), { code: "P2025" });
      if (data.fullname !== undefined) user.fullname = data.fullname;
      if (data.username !== undefined) user.username = data.username;
      if (data.email !== undefined) user.email = data.email;
      if (data.role !== undefined) user.role = data.role;
      if (data.password !== undefined) user.password = data.password;
      user.updatedAt = new Date();
      return projectFields(user, select);
    }),
    delete: vi.fn(async ({ where }: any) => {
      const idx = store.users.findIndex((u) => u.id === where.id);
      if (idx === -1) throw Object.assign(new Error("Not found"), { code: "P2025" });
      const [removed] = store.users.splice(idx, 1);
      store.organizationMembers = store.organizationMembers.filter(
        (m) => m.userId !== where.id,
      );
      store.teamMembers = store.teamMembers.filter((m) => m.userId !== where.id);
      return removed;
    }),
  },
  organization: {
    create: vi.fn(async ({ data }: any) => {
      const now = new Date();
      const org: MockOrganization = {
        id: nextId("org"),
        name: data.name,
        description: data.description ?? null,
        createdAt: now,
        updatedAt: now,
      };
      store.organizations.push(org);
      return { ...org };
    }),
    findMany: vi.fn(async ({ where }: any) => {
      const userId = where?.members?.some?.userId;
      return store.organizations.filter((org) =>
        userId
          ? store.organizationMembers.some(
              (m) => m.organizationId === org.id && m.userId === userId,
            )
          : true,
      );
    }),
    findUnique: vi.fn(async ({ where }: any) => {
      return store.organizations.find((o) => o.id === where.id) ?? null;
    }),
    update: vi.fn(async ({ where, data }: any) => {
      const org = store.organizations.find((o) => o.id === where.id);
      if (!org) throw Object.assign(new Error("Not found"), { code: "P2025" });
      if (data.name !== undefined) org.name = data.name;
      if (data.description !== undefined) org.description = data.description;
      org.updatedAt = new Date();
      return { ...org };
    }),
    delete: vi.fn(async ({ where }: any) => {
      const idx = store.organizations.findIndex((o) => o.id === where.id);
      if (idx === -1) throw Object.assign(new Error("Not found"), { code: "P2025" });
      const [removed] = store.organizations.splice(idx, 1);
      store.organizationMembers = store.organizationMembers.filter(
        (m) => m.organizationId !== where.id,
      );
      return removed;
    }),
  },
  organizationMember: {
    create: vi.fn(async ({ data, include }: any) => {
      if (
        store.organizationMembers.some(
          (m) => m.userId === data.userId && m.organizationId === data.organizationId,
        )
      ) {
        throw Object.assign(new Error("Unique violation"), { code: "P2002" });
      }
      const member: MockOrganizationMember = {
        id: nextId("orgm"),
        role: data.role ?? "MEMBER",
        userId: data.userId,
        organizationId: data.organizationId,
        joinedAt: new Date(),
      };
      store.organizationMembers.push(member);
      if (include?.user) {
        const user = store.users.find((u) => u.id === member.userId);
        return {
          ...member,
          user: user ? projectFields(user, include.user.select) : null,
        };
      }
      return { ...member };
    }),
    findUnique: vi.fn(async ({ where }: any) => {
      const key = where?.userId_organizationId;
      if (!key) return null;
      return (
        store.organizationMembers.find(
          (m) => m.userId === key.userId && m.organizationId === key.organizationId,
        ) ?? null
      );
    }),
    findFirst: vi.fn(async ({ where }: any) => {
      return (
        store.organizationMembers.find((m) => {
          if (where?.userId && m.userId !== where.userId) return false;
          if (where?.organization?.members?.some?.userId) {
            const requesterId = where.organization.members.some.userId;
            return store.organizationMembers.some(
              (other) =>
                other.organizationId === m.organizationId &&
                other.userId === requesterId,
            );
          }
          return true;
        }) ?? null
      );
    }),
    findMany: vi.fn(async ({ where, include, select }: any) => {
      const list = store.organizationMembers.filter(
        (m) =>
          (!where?.organizationId || m.organizationId === where.organizationId) &&
          (!where?.userId || m.userId === where.userId) &&
          (!where?.role || m.role === where.role),
      );
      return list.map((m) => {
        if (include?.user) {
          const user = store.users.find((u) => u.id === m.userId);
          return {
            ...m,
            user: user ? projectFields(user, include.user.select) : null,
          };
        }
        return projectFields(m, select);
      });
    }),
    count: vi.fn(async ({ where }: any) => {
      return store.organizationMembers.filter(
        (m) =>
          (!where?.organizationId || m.organizationId === where.organizationId) &&
          (!where?.role || m.role === where.role),
      ).length;
    }),
    delete: vi.fn(async ({ where }: any) => {
      const key = where.userId_organizationId;
      const idx = store.organizationMembers.findIndex(
        (m) => m.userId === key.userId && m.organizationId === key.organizationId,
      );
      if (idx === -1) throw Object.assign(new Error("Not found"), { code: "P2025" });
      const [removed] = store.organizationMembers.splice(idx, 1);
      return removed;
    }),
  },
  team: {
    create: vi.fn(async ({ data }: any) => {
      if (
        store.teams.some(
          (t) => t.organizationId === data.organizationId && t.name === data.name,
        )
      ) {
        throw Object.assign(new Error("Unique violation"), { code: "P2002" });
      }
      const now = new Date();
      const team: MockTeam = {
        id: nextId("team"),
        name: data.name,
        description: data.description ?? null,
        organizationId: data.organizationId,
        createdAt: now,
        updatedAt: now,
      };
      store.teams.push(team);
      return { ...team };
    }),
    findMany: vi.fn(async ({ where }: any) => {
      return store.teams.filter((t) => {
        if (where?.organizationId && t.organizationId !== where.organizationId) {
          return false;
        }
        const userId = where?.organization?.members?.some?.userId;
        if (userId) {
          return store.organizationMembers.some(
            (m) => m.organizationId === t.organizationId && m.userId === userId,
          );
        }
        return true;
      });
    }),
    findUnique: vi.fn(async ({ where }: any) => {
      return store.teams.find((t) => t.id === where.id) ?? null;
    }),
    update: vi.fn(async ({ where, data }: any) => {
      const team = store.teams.find((t) => t.id === where.id);
      if (!team) throw Object.assign(new Error("Not found"), { code: "P2025" });
      if (data.name !== undefined) team.name = data.name;
      if (data.description !== undefined) team.description = data.description;
      team.updatedAt = new Date();
      return { ...team };
    }),
    delete: vi.fn(async ({ where }: any) => {
      const idx = store.teams.findIndex((t) => t.id === where.id);
      if (idx === -1) throw Object.assign(new Error("Not found"), { code: "P2025" });
      const [removed] = store.teams.splice(idx, 1);
      store.teamMembers = store.teamMembers.filter((tm) => tm.teamId !== where.id);
      store.tasks = store.tasks.filter((tk) => tk.teamId !== where.id);
      return removed;
    }),
  },
  teamMember: {
    create: vi.fn(async ({ data, include }: any) => {
      if (
        store.teamMembers.some(
          (m) => m.userId === data.userId && m.teamId === data.teamId,
        )
      ) {
        throw Object.assign(new Error("Unique violation"), { code: "P2002" });
      }
      const member: MockTeamMember = {
        id: nextId("tm"),
        role: data.role ?? "MEMBER",
        userId: data.userId,
        teamId: data.teamId,
        joinedAt: new Date(),
      };
      store.teamMembers.push(member);
      if (include?.user) {
        const user = store.users.find((u) => u.id === member.userId);
        return {
          ...member,
          user: user ? projectFields(user, include.user.select) : null,
        };
      }
      return { ...member };
    }),
    findUnique: vi.fn(async ({ where }: any) => {
      const key = where?.userId_teamId;
      if (!key) return null;
      return (
        store.teamMembers.find(
          (m) => m.userId === key.userId && m.teamId === key.teamId,
        ) ?? null
      );
    }),
    findMany: vi.fn(async ({ where, include }: any) => {
      const list = store.teamMembers.filter(
        (m) => !where?.teamId || m.teamId === where.teamId,
      );
      return list.map((m) => {
        if (include?.user) {
          const user = store.users.find((u) => u.id === m.userId);
          return {
            ...m,
            user: user ? projectFields(user, include.user.select) : null,
          };
        }
        return { ...m };
      });
    }),
    delete: vi.fn(async ({ where }: any) => {
      const key = where.userId_teamId;
      const idx = store.teamMembers.findIndex(
        (m) => m.userId === key.userId && m.teamId === key.teamId,
      );
      if (idx === -1) throw Object.assign(new Error("Not found"), { code: "P2025" });
      const [removed] = store.teamMembers.splice(idx, 1);
      return removed;
    }),
  },
  task: {
    create: vi.fn(async ({ data, include }: any) => {
      const now = new Date();
      const task: MockTask = {
        id: nextId("tsk"),
        title: data.title,
        description: data.description ?? null,
        status: data.status ?? "TODO",
        priority: data.priority ?? "MEDIUM",
        teamId: data.teamId,
        assigneeId: data.assigneeId ?? null,
        dueDate: data.dueDate ?? null,
        createdAt: now,
        updatedAt: now,
      };
      store.tasks.push(task);
      if (include?.assignee) {
        const user = task.assigneeId
          ? store.users.find((u) => u.id === task.assigneeId)
          : null;
        return {
          ...task,
          assignee: user ? projectFields(user, include.assignee.select) : null,
        };
      }
      return { ...task };
    }),
    findMany: vi.fn(async ({ where, include }: any) => {
      const list = store.tasks.filter((task) => {
        if (where?.teamId && task.teamId !== where.teamId) return false;
        if (where?.status && task.status !== where.status) return false;
        if (where?.priority && task.priority !== where.priority) return false;
        if (where?.assigneeId && task.assigneeId !== where.assigneeId) return false;
        const team = store.teams.find((t) => t.id === task.teamId);
        if (!team) return false;
        if (where?.team?.OR) {
          const matchesAny = where.team.OR.some((cond: any) => {
            if (cond.members?.some?.userId) {
              return store.teamMembers.some(
                (tm) => tm.teamId === team.id && tm.userId === cond.members.some.userId,
              );
            }
            if (cond.organization?.members?.some?.userId) {
              const uid = cond.organization.members.some.userId;
              const roles = cond.organization.members.some.role?.in;
              return store.organizationMembers.some(
                (om) =>
                  om.organizationId === team.organizationId &&
                  om.userId === uid &&
                  (!roles || roles.includes(om.role)),
              );
            }
            return false;
          });
          if (!matchesAny) return false;
        }
        if (where?.team?.organization?.members?.some?.userId) {
          const uid = where.team.organization.members.some.userId;
          if (
            !store.organizationMembers.some(
              (om) => om.organizationId === team.organizationId && om.userId === uid,
            )
          ) {
            return false;
          }
        }
        return true;
      });
      return list.map((task) => {
        if (include?.assignee) {
          const user = task.assigneeId
            ? store.users.find((u) => u.id === task.assigneeId)
            : null;
          return {
            ...task,
            assignee: user ? projectFields(user, include.assignee.select) : null,
          };
        }
        return { ...task };
      });
    }),
    findUnique: vi.fn(async ({ where, include }: any) => {
      const task = store.tasks.find((t) => t.id === where.id);
      if (!task) return null;
      if (include?.assignee) {
        const user = task.assigneeId
          ? store.users.find((u) => u.id === task.assigneeId)
          : null;
        return {
          ...task,
          assignee: user ? projectFields(user, include.assignee.select) : null,
        };
      }
      return { ...task };
    }),
    update: vi.fn(async ({ where, data, include }: any) => {
      const task = store.tasks.find((t) => t.id === where.id);
      if (!task) throw Object.assign(new Error("Not found"), { code: "P2025" });
      if (data.title !== undefined) task.title = data.title;
      if (data.description !== undefined) task.description = data.description;
      if (data.status !== undefined) task.status = data.status;
      if (data.priority !== undefined) task.priority = data.priority;
      if (data.assigneeId !== undefined) task.assigneeId = data.assigneeId;
      if (data.dueDate !== undefined) task.dueDate = data.dueDate;
      task.updatedAt = new Date();
      if (include?.assignee) {
        const user = task.assigneeId
          ? store.users.find((u) => u.id === task.assigneeId)
          : null;
        return {
          ...task,
          assignee: user ? projectFields(user, include.assignee.select) : null,
        };
      }
      return { ...task };
    }),
    delete: vi.fn(async ({ where }: any) => {
      const idx = store.tasks.findIndex((t) => t.id === where.id);
      if (idx === -1) throw Object.assign(new Error("Not found"), { code: "P2025" });
      const [removed] = store.tasks.splice(idx, 1);
      return removed;
    }),
  },
  invitation: {
    create: vi.fn(async ({ data, include }: any) => {
      const inv: MockInvitation = {
        id: nextId("inv"),
        email: data.email,
        status: "PENDING",
        role: data.role ?? "MEMBER",
        organizationId: data.organizationId,
        senderId: data.senderId,
        expiresAt: data.expiresAt,
        createdAt: new Date(),
      };
      store.invitations.push(inv);
      const org = store.organizations.find((o) => o.id === inv.organizationId);
      const sender = store.users.find((u) => u.id === inv.senderId);
      return {
        ...inv,
        ...(include?.organization
          ? {
              organization: org
                ? projectFields(org, include.organization.select)
                : null,
            }
          : {}),
        ...(include?.sender
          ? { sender: sender ? projectFields(sender, include.sender.select) : null }
          : {}),
      };
    }),
    findFirst: vi.fn(async ({ where }: any) => {
      return (
        store.invitations.find(
          (i) =>
            (!where?.email || i.email === where.email) &&
            (!where?.organizationId || i.organizationId === where.organizationId) &&
            (!where?.status || i.status === where.status) &&
            (!where?.expiresAt?.gt || i.expiresAt > where.expiresAt.gt),
        ) ?? null
      );
    }),
    findMany: vi.fn(async ({ where, include }: any) => {
      return store.invitations
        .filter(
          (i) =>
            (!where?.email || i.email === where.email) &&
            (!where?.organizationId || i.organizationId === where.organizationId) &&
            (!where?.status || i.status === where.status),
        )
        .map((inv) => {
          const org = store.organizations.find((o) => o.id === inv.organizationId);
          const sender = store.users.find((u) => u.id === inv.senderId);
          return {
            ...inv,
            ...(include?.organization
              ? {
                  organization: org
                    ? projectFields(org, include.organization.select)
                    : null,
                }
              : {}),
            ...(include?.sender
              ? {
                  sender: sender ? projectFields(sender, include.sender.select) : null,
                }
              : {}),
          };
        });
    }),
    findUnique: vi.fn(async ({ where, include }: any) => {
      const inv = store.invitations.find((i) => i.id === where.id);
      if (!inv) return null;
      const org = store.organizations.find((o) => o.id === inv.organizationId);
      const sender = store.users.find((u) => u.id === inv.senderId);
      return {
        ...inv,
        ...(include?.organization
          ? {
              organization: org
                ? projectFields(org, include.organization.select)
                : null,
            }
          : {}),
        ...(include?.sender
          ? { sender: sender ? projectFields(sender, include.sender.select) : null }
          : {}),
      };
    }),
    update: vi.fn(async ({ where, data, include }: any) => {
      const inv = store.invitations.find((i) => i.id === where.id);
      if (!inv) throw Object.assign(new Error("Not found"), { code: "P2025" });
      if (data.status !== undefined) inv.status = data.status;
      const org = store.organizations.find((o) => o.id === inv.organizationId);
      const sender = store.users.find((u) => u.id === inv.senderId);
      return {
        ...inv,
        ...(include?.organization
          ? {
              organization: org
                ? projectFields(org, include.organization.select)
                : null,
            }
          : {}),
        ...(include?.sender
          ? { sender: sender ? projectFields(sender, include.sender.select) : null }
          : {}),
      };
    }),
    updateMany: vi.fn(async ({ where, data }: any) => {
      let count = 0;
      for (const inv of store.invitations) {
        const match =
          (!where?.id || inv.id === where.id) &&
          (!where?.email || inv.email === where.email) &&
          (!where?.organizationId || inv.organizationId === where.organizationId) &&
          (!where?.status || inv.status === where.status) &&
          (!where?.expiresAt?.gt || inv.expiresAt > where.expiresAt.gt) &&
          (!where?.expiresAt?.lte || inv.expiresAt <= where.expiresAt.lte);
        if (match) {
          if (data.status !== undefined) inv.status = data.status;
          count++;
        }
      }
      return { count };
    }),
  },
  $transaction: vi.fn(async (cb: any) => cb(mockPrisma)),
};

vi.mock("../config/db", () => ({
  prisma: mockPrisma,
}));

process.env.JWT_ACCESS_TOKEN_SECRET = "test-access-secret-key-12345";
process.env.JWT_REFRESH_TOKEN_SECRET = "test-refresh-secret-key-12345";

const { default: app } = await import("../app");
const { generateAccessToken } = await import("../utils/jwt");

describe("Dev-Hub Backend API & Security", () => {
  beforeEach(() => {
    store.users = [];
    store.organizations = [];
    store.organizationMembers = [];
    store.teams = [];
    store.teamMembers = [];
    store.tasks = [];
    store.invitations = [];
    store.seq = 0;
    vi.clearAllMocks();
  });

  const registerAndLogin = async (
    username: string,
    email: string,
    password = "Password123!",
  ) => {
    const reg = await request(app)
      .post("/auth/api/v1/register")
      .send({ username, email, password });
    expect(reg.status).toBe(201);
    expect(reg.body.password).toBeUndefined();

    const login = await request(app)
      .post("/auth/api/v1/login")
      .send({ email, password });
    expect(login.status).toBe(200);
    expect(login.body.user.password).toBeUndefined();

    return {
      user: login.body.user,
      token: login.body.accessToken as string,
      cookies: login.headers["set-cookie"] as unknown as string[],
    };
  };

  it("handles auth security: prevents password leak, user enumeration, refresh exp crash, logout cookie path, and invalid JWT crash", async () => {
    const alice = await registerAndLogin("alice", "Alice@Example.com");

    // Duplicate username should fail cleanly with 409
    const dupUser = await request(app).post("/auth/api/v1/register").send({
      username: "alice",
      email: "other@example.com",
      password: "Password123!",
    });
    expect(dupUser.status).toBe(409);

    // Non-existent email vs wrong password return identical 401 (no user enumeration)
    const missingUser = await request(app)
      .post("/auth/api/v1/login")
      .send({ email: "nobody@example.com", password: "Password123!" });
    const badPass = await request(app)
      .post("/auth/api/v1/login")
      .send({ email: "alice@example.com", password: "wrong" });
    expect(missingUser.status).toBe(401);
    expect(badPass.status).toBe(401);
    expect(missingUser.body.message).toBe(badPass.body.message);

    // Malformed JWT returns 401 cleanly instead of ReferenceError crash
    const invalidAuth = await request(app)
      .get("/auth/api/v1/check-auth")
      .set("Authorization", "Bearer invalid.jwt.token");
    expect(invalidAuth.status).toBe(401);

    // Refresh token works cleanly without throwing on exp claim
    const refreshCookie = alice.cookies[0].split(";")[0];
    const refreshed = await request(app)
      .get("/auth/api/v1/refresh-token")
      .set("Cookie", refreshCookie);
    expect(refreshed.status).toBe(200);
    expect(typeof refreshed.body.accessToken).toBe("string");

    // Logout clears refreshToken using /auth/api/v1 path
    const logout = await request(app)
      .post("/auth/api/v1/logout")
      .set("Authorization", `Bearer ${alice.token}`);
    expect(logout.status).toBe(200);
    expect(logout.headers["set-cookie"][0]).toContain("Path=/auth/api/v1");

    // Malformed JSON returns 400 without leaking stack traces
    const malformedJson = await request(app)
      .post("/auth/api/v1/login")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(malformedJson.status).toBe(400);
  });

  it("enforces organization & member RBAC, tenant isolation, and prevents password leaks", async () => {
    const owner = await registerAndLogin("owner1", "owner1@example.com");
    const outsider = await registerAndLogin("outsider1", "outsider1@example.com");

    const orgRes = await request(app)
      .post("/organization/api/v1")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ name: "Acme Corp", description: "Engineering" });
    expect(orgRes.status).toBe(201);
    const orgId = orgRes.body.id;

    // Outsider cannot see owner's organization
    const outsiderList = await request(app)
      .get("/organization/api/v1")
      .set("Authorization", `Bearer ${outsider.token}`);
    expect(outsiderList.status).toBe(200);
    expect(outsiderList.body).toEqual([]);

    const outsiderGet = await request(app)
      .get(`/organization/api/v1/${orgId}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    expect(outsiderGet.status).toBe(403);

    // Outsider cannot self-join or update or delete org
    const outsiderJoin = await request(app)
      .post(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${outsider.token}`)
      .send({ userId: outsider.user.id });
    expect(outsiderJoin.status).toBe(403);

    const outsiderUpdate = await request(app)
      .put(`/organization/api/v1/${orgId}`)
      .set("Authorization", `Bearer ${outsider.token}`)
      .send({ name: "Hacked" });
    expect(outsiderUpdate.status).toBe(403);

    // Owner adds outsider as MEMBER and inspects members (no password hash leaked)
    const addMember = await request(app)
      .post(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ userId: outsider.user.id, role: "MEMBER" });
    expect(addMember.status).toBe(201);
    expect(addMember.body.user.password).toBeUndefined();

    const membersRes = await request(app)
      .get(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(membersRes.status).toBe(200);
    expect(membersRes.body).toHaveLength(2);
    for (const m of membersRes.body) {
      expect(m.user.password).toBeUndefined();
    }

    // Sole owner cannot be removed
    const removeSoleOwner = await request(app)
      .delete(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({});
    expect(removeSoleOwner.status).toBe(400);

    // Regular member cannot delete org, owner can
    const memberDeleteOrg = await request(app)
      .delete(`/organization/api/v1/${orgId}`)
      .set("Authorization", `Bearer ${outsider.token}`);
    expect(memberDeleteOrg.status).toBe(403);

    const ownerDeleteOrg = await request(app)
      .delete(`/organization/api/v1/${orgId}`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(ownerDeleteOrg.status).toBe(204);
  });

  it("enforces invitation lifecycle, expiration, revocation, and prevents privilege escalation", async () => {
    const owner = await registerAndLogin("invowner", "invowner@example.com");
    const admin = await registerAndLogin("invadmin", "invadmin@example.com");
    const invitee = await registerAndLogin("invitee", "invitee@example.com");
    const attacker = await registerAndLogin("attacker", "attacker@example.com");

    const orgRes = await request(app)
      .post("/organization/api/v1")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ name: "Invite Org" });
    const orgId = orgRes.body.id;

    await request(app)
      .post(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ userId: admin.user.id, role: "ADMIN" });

    // ADMIN cannot invite another OWNER
    const escalateInvite = await request(app)
      .post("/invitation/api/v1")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        email: "invitee@example.com",
        organizationId: orgId,
        role: "OWNER",
      });
    expect(escalateInvite.status).toBe(403);

    // ADMIN invites invitee as MEMBER
    const createInv = await request(app)
      .post("/invitation/api/v1")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        email: "Invitee@Example.com",
        organizationId: orgId,
        role: "MEMBER",
      });
    expect(createInv.status).toBe(201);
    expect(createInv.body.sender.password).toBeUndefined();
    const invId = createInv.body.id;

    // Duplicate pending invitation is blocked with 409
    const dupInv = await request(app)
      .post("/invitation/api/v1")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        email: "invitee@example.com",
        organizationId: orgId,
      });
    expect(dupInv.status).toBe(409);

    // Attacker cannot view or accept invitee's invitation
    const attackerView = await request(app)
      .get(`/invitation/api/v1/${invId}`)
      .set("Authorization", `Bearer ${attacker.token}`);
    expect(attackerView.status).toBe(403);

    const attackerAccept = await request(app)
      .post(`/invitation/api/v1/${invId}/accept`)
      .set("Authorization", `Bearer ${attacker.token}`);
    expect(attackerAccept.status).toBe(403);

    // Invitee lists their invitations and accepts
    const myInvs = await request(app)
      .get("/invitation/api/v1/my")
      .set("Authorization", `Bearer ${invitee.token}`);
    expect(myInvs.status).toBe(200);
    expect(myInvs.body).toHaveLength(1);

    const acceptRes = await request(app)
      .post(`/invitation/api/v1/${invId}/accept`)
      .set("Authorization", `Bearer ${invitee.token}`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.invitation.status).toBe("ACCEPTED");
    expect(acceptRes.body.membership.organizationId).toBe(orgId);

    // Accepting again fails with 409
    const reaccept = await request(app)
      .post(`/invitation/api/v1/${invId}/accept`)
      .set("Authorization", `Bearer ${invitee.token}`);
    expect(reaccept.status).toBe(409);

    // Revoke flow for another email
    const inv2 = await request(app)
      .post("/invitation/api/v1")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ email: "attacker@example.com", organizationId: orgId });
    expect(inv2.status).toBe(201);

    const orgInvs = await request(app)
      .get(`/invitation/api/v1/organization/${orgId}`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(orgInvs.status).toBe(200);
    expect(orgInvs.body).toHaveLength(2);

    const revokeRes = await request(app)
      .patch(`/invitation/api/v1/${inv2.body.id}/revoke`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.status).toBe("REVOKED");

    const acceptRevoked = await request(app)
      .post(`/invitation/api/v1/${inv2.body.id}/accept`)
      .set("Authorization", `Bearer ${attacker.token}`);
    expect(acceptRevoked.status).toBe(400);
  });

  it("enforces team & task routes, role-based task permissions, nullable dueDate, and cross-tenant protection", async () => {
    const owner = await registerAndLogin("towner", "towner@example.com");
    const leader = await registerAndLogin("tleader", "tleader@example.com");
    const dev = await registerAndLogin("tdev", "tdev@example.com");
    const otherMember = await registerAndLogin("tother", "tother@example.com");
    const outsider = await registerAndLogin("tout", "tout@example.com");

    const orgRes = await request(app)
      .post("/organization/api/v1")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ name: "Dev Hub Org" });
    const orgId = orgRes.body.id;

    await request(app)
      .post(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ userId: leader.user.id, role: "MEMBER" });

    await request(app)
      .post(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ userId: dev.user.id, role: "MEMBER" });

    await request(app)
      .post(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ userId: otherMember.user.id, role: "MEMBER" });

    // Regular member cannot create a team; owner can
    const devCreateTeam = await request(app)
      .post(`/team/api/v1/organization/${orgId}`)
      .set("Authorization", `Bearer ${dev.token}`)
      .send({ name: "Backend" });
    expect(devCreateTeam.status).toBe(403);

    const teamRes = await request(app)
      .post(`/team/api/v1/organization/${orgId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ name: "Backend", description: "API team" });
    expect(teamRes.status).toBe(201);
    const teamId = teamRes.body.id;

    // Cannot add outsider who is not in the organization
    const addOutsiderToTeam = await request(app)
      .post("/team/api/v1/members")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ teamId, userId: outsider.user.id });
    expect(addOutsiderToTeam.status).toBe(400);

    // Owner adds leader (LEADER), dev (MEMBER), and otherMember (MEMBER) to team
    const addLeaderToTeam = await request(app)
      .post("/team/api/v1/members")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ teamId, userId: leader.user.id, role: "LEADER" });
    expect(addLeaderToTeam.status).toBe(201);

    const addDevToTeam = await request(app)
      .post("/team/api/v1/members")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ teamId, userId: dev.user.id, role: "MEMBER" });
    expect(addDevToTeam.status).toBe(201);
    expect(addDevToTeam.body.user.password).toBeUndefined();

    const addOtherToTeam = await request(app)
      .post("/team/api/v1/members")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ teamId, userId: otherMember.user.id, role: "MEMBER" });
    expect(addOtherToTeam.status).toBe(201);

    // Outsider and regular team MEMBER cannot create tasks
    const outsiderCreateTask = await request(app)
      .post("/task/api/v1")
      .set("Authorization", `Bearer ${outsider.token}`)
      .send({ title: "Sneaky task", teamId });
    expect(outsiderCreateTask.status).toBe(403);

    const memberCreateTask = await request(app)
      .post("/task/api/v1")
      .set("Authorization", `Bearer ${dev.token}`)
      .send({ title: "Unauthorized member task", teamId });
    expect(memberCreateTask.status).toBe(403);

    // Team LEADER can create a task assigned to dev
    const taskRes = await request(app)
      .post("/task/api/v1")
      .set("Authorization", `Bearer ${leader.token}`)
      .send({
        title: "Build task routes",
        priority: "HIGH",
        teamId,
        assigneeId: dev.user.id,
        dueDate: "2026-12-01T10:00:00.000Z",
      });
    expect(taskRes.status).toBe(201);
    expect(taskRes.body.assignee.password).toBeUndefined();
    const taskId = taskRes.body.id;

    // Regular team MEMBER cannot edit task details or change priority
    const memberEditTitle = await request(app)
      .patch(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${dev.token}`)
      .send({ title: "Hijacked title" });
    expect(memberEditTitle.status).toBe(403);

    const memberChangePriority = await request(app)
      .patch(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${dev.token}`)
      .send({ priority: "URGENT" });
    expect(memberChangePriority.status).toBe(403);

    // Cannot assign task to outsider (as leader)
    const assignOutsider = await request(app)
      .patch(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${leader.token}`)
      .send({ assigneeId: outsider.user.id });
    expect(assignOutsider.status).toBe(400);

    // Team LEADER clearing dueDate with null preserves null (does not coerce to 1970-01-01)
    const clearDueDate = await request(app)
      .patch(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${leader.token}`)
      .send({ dueDate: null, priority: "URGENT" });
    expect(clearDueDate.status).toBe(200);
    expect(clearDueDate.body.dueDate).toBeNull();
    expect(clearDueDate.body.priority).toBe("URGENT");

    // Non-assigned team MEMBER cannot change task status via /status or PATCH /:id
    const otherMemberStatus = await request(app)
      .patch(`/task/api/v1/${taskId}/status`)
      .set("Authorization", `Bearer ${otherMember.token}`)
      .send({ status: "IN_PROGRESS" });
    expect(otherMemberStatus.status).toBe(403);

    const otherMemberPatchStatus = await request(app)
      .patch(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${otherMember.token}`)
      .send({ status: "IN_PROGRESS" });
    expect(otherMemberPatchStatus.status).toBe(403);

    // Assigned team MEMBER (dev) can change status via /status and status-only PATCH
    const patchStatus = await request(app)
      .patch(`/task/api/v1/${taskId}/status`)
      .set("Authorization", `Bearer ${dev.token}`)
      .send({ status: "IN_REVIEW" });
    expect(patchStatus.status).toBe(200);
    expect(patchStatus.body.status).toBe("IN_REVIEW");

    const statusOnlyPatch = await request(app)
      .patch(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${dev.token}`)
      .send({ status: "DONE" });
    expect(statusOnlyPatch.status).toBe(200);
    expect(statusOnlyPatch.body.status).toBe("DONE");

    // Team LEADER can also change status
    const leaderStatusPatch = await request(app)
      .patch(`/task/api/v1/${taskId}/status`)
      .set("Authorization", `Bearer ${leader.token}`)
      .send({ status: "IN_PROGRESS" });
    expect(leaderStatusPatch.status).toBe(200);
    expect(leaderStatusPatch.body.status).toBe("IN_PROGRESS");

    // Get my tasks & team tasks
    const myTasks = await request(app)
      .get("/task/api/v1/my-tasks")
      .set("Authorization", `Bearer ${dev.token}`);
    expect(myTasks.status).toBe(200);
    expect(myTasks.body).toHaveLength(1);

    const teamTasks = await request(app)
      .get(`/task/api/v1/team/${teamId}`)
      .set("Authorization", `Bearer ${dev.token}`);
    expect(teamTasks.status).toBe(200);
    expect(teamTasks.body).toHaveLength(1);

    // Regular team member cannot delete task; org owner can
    const devDeleteTask = await request(app)
      .delete(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${dev.token}`);
    expect(devDeleteTask.status).toBe(403);

    const ownerDeleteTask = await request(app)
      .delete(`/task/api/v1/${taskId}`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(ownerDeleteTask.status).toBe(204);

    // Team delete returns 204 empty body and doesn't collide with /members
    const devLeaveTeam = await request(app)
      .delete("/team/api/v1/members")
      .set("Authorization", `Bearer ${dev.token}`)
      .send({ teamId });
    expect(devLeaveTeam.status).toBe(200);

    const deleteTeam = await request(app)
      .delete(`/team/api/v1/${teamId}`)
      .set("Authorization", `Bearer ${owner.token}`);
    expect(deleteTeam.status).toBe(204);
    expect(deleteTeam.text).toBe("");
  });

  it("rejects expired invitations and deleted user refresh tokens cleanly", async () => {
    const owner = await registerAndLogin("expowner", "expowner@example.com");
    const invitee = await registerAndLogin("expinvitee", "expinvitee@example.com");

    const orgRes = await request(app)
      .post("/organization/api/v1")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ name: "Expiry Org" });
    const orgId = orgRes.body.id;

    const invRes = await request(app)
      .post("/invitation/api/v1")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ email: "expinvitee@example.com", organizationId: orgId });
    expect(invRes.status).toBe(201);

    // Force expiration in mock store
    store.invitations[0].expiresAt = new Date(Date.now() - 60_000);

    const acceptExpired = await request(app)
      .post(`/invitation/api/v1/${invRes.body.id}/accept`)
      .set("Authorization", `Bearer ${invitee.token}`);
    expect(acceptExpired.status).toBe(400);
    expect(store.invitations[0].status).toBe("EXPIRED");

    // Deleted user cannot refresh access token
    const { generateRefreshToken } = await import("../utils/jwt");
    const ghostRefresh = generateRefreshToken({
      id: "deleted_user_id",
      email: "ghost@example.com",
      role: "DEVELOPER",
    });

    const refreshRes = await request(app)
      .get("/auth/api/v1/refresh-token")
      .set("Cookie", `refreshToken=${ghostRefresh}`);
    expect(refreshRes.status).toBe(401);

    // Invalid refresh token returns 401 instead of 500
    const badRefreshRes = await request(app)
      .get("/auth/api/v1/refresh-token")
      .set("Cookie", "refreshToken=not.a.valid.jwt");
    expect(badRefreshRes.status).toBe(401);

    const ghostToken = generateAccessToken({
      id: "deleted_user_id",
      email: "ghost@example.com",
      role: "DEVELOPER",
    });
    const orgList = await request(app)
      .get("/organization/api/v1")
      .set("Authorization", `Bearer ${ghostToken}`);
    expect(orgList.status).toBe(200);
    expect(orgList.body).toEqual([]);
  });

  it("supports user profile, password change, search, cross-org privacy, and safe account deletion", async () => {
    const alice = await registerAndLogin("u_alice", "u_alice@example.com");
    const bob = await registerAndLogin("u_bob", "u_bob@example.com");

    // Get current user (no password hash)
    const meRes = await request(app)
      .get("/user/api/v1/me")
      .set("Authorization", `Bearer ${alice.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.username).toBe("u_alice");
    expect(meRes.body.password).toBeUndefined();

    // Update profile
    const updateRes = await request(app)
      .patch("/user/api/v1/me")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({
        fullname: "Alice Cooper",
        role: "FULLSTACK_DEVELOPER",
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.fullname).toBe("Alice Cooper");
    expect(updateRes.body.role).toBe("FULLSTACK_DEVELOPER");

    // Reject duplicate username on update
    const dupUsername = await request(app)
      .patch("/user/api/v1/me")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ username: "u_bob" });
    expect(dupUsername.status).toBe(409);

    // Search users (rejects < 2 chars, finds matches without password)
    const shortSearch = await request(app)
      .get("/user/api/v1/search?q=a")
      .set("Authorization", `Bearer ${alice.token}`);
    expect(shortSearch.status).toBe(400);

    const searchRes = await request(app)
      .get("/user/api/v1/search?q=u_bob")
      .set("Authorization", `Bearer ${alice.token}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body).toHaveLength(1);
    expect(searchRes.body[0].password).toBeUndefined();

    // Cannot view unrelated user profile by ID before sharing an org
    const blockedProfile = await request(app)
      .get(`/user/api/v1/${bob.user.id}`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(blockedProfile.status).toBe(403);

    // Create org and add bob -> now alice can view bob's profile, and cannot delete account while sole owner
    const orgRes = await request(app)
      .post("/organization/api/v1")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ name: "User Org" });
    const orgId = orgRes.body.id;

    await request(app)
      .post(`/organization/api/v1/${orgId}/members`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ userId: bob.user.id, role: "MEMBER" });

    const allowedProfile = await request(app)
      .get(`/user/api/v1/${bob.user.id}`)
      .set("Authorization", `Bearer ${alice.token}`);
    expect(allowedProfile.status).toBe(200);
    expect(allowedProfile.body.password).toBeUndefined();

    // Change password
    const wrongPassChange = await request(app)
      .patch("/user/api/v1/me/password")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ currentPassword: "wrong", newPassword: "NewPassword123!" });
    expect(wrongPassChange.status).toBe(400);

    const changePass = await request(app)
      .patch("/user/api/v1/me/password")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({
        currentPassword: "Password123!",
        newPassword: "NewPassword123!",
      });
    expect(changePass.status).toBe(200);

    // Cannot delete account while sole owner of org
    const blockedDelete = await request(app)
      .delete("/user/api/v1/me")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ password: "NewPassword123!" });
    expect(blockedDelete.status).toBe(400);

    // Bob (not sole owner) can delete own account with valid password
    const bobDelete = await request(app)
      .delete("/user/api/v1/me")
      .set("Authorization", `Bearer ${bob.token}`)
      .send({ password: "Password123!" });
    expect(bobDelete.status).toBe(200);
    expect(bobDelete.headers["set-cookie"][0]).toContain("Path=/auth/api/v1");
  });
});
