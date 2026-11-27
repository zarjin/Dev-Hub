import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { z } from "zod";
import { prisma } from "../config/db";
import type { TaskPriority, TaskStatus } from "../generated/prisma";
import {
  getAuthUser,
  getSingleParam,
  handleControllerError,
  isOrgAdminOrOwner,
  requireTeamAccess,
  safeUserSelect,
} from "../utils/permissions";

const taskInclude = {
  assignee: {
    select: safeUserSelect,
  },
} as const;

const taskFilterQuerySchema = z.object({
  teamId: z.string().trim().min(1).optional(),
  status: z
    .enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE", "BLOCKED"])
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  assigneeId: z.string().trim().min(1).optional(),
});

const hasTaskManagementRole = (access: {
  orgMembership: { role: "OWNER" | "ADMIN" | "MEMBER" };
  teamMembership: { role: "LEADER" | "MEMBER" } | null;
}) =>
  isOrgAdminOrOwner(access.orgMembership.role) ||
  access.teamMembership?.role === "LEADER";

const ensureAssigneeInOrganization = async (
  res: Response,
  assigneeId: string,
  organizationId: string,
): Promise<boolean> => {
  const orgMember = await prisma.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: assigneeId,
        organizationId,
      },
    },
  });

  if (!orgMember) {
    res.status(StatusCodes.BAD_REQUEST).json({
      error: "Assignee must be a member of the organization",
    });
    return false;
  }

  return true;
};

export const createTask = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { title, description, status, priority, teamId, assigneeId, dueDate } =
      req.body;

    const access = await requireTeamAccess(res, user.id, teamId, {
      requireManagement: true,
    });
    if (!access) return;

    if (assigneeId) {
      const validAssignee = await ensureAssigneeInOrganization(
        res,
        assigneeId,
        access.team.organizationId,
      );
      if (!validAssignee) return;
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status,
        priority,
        teamId,
        assigneeId: assigneeId ?? null,
        dueDate: dueDate ?? null,
      },
      include: taskInclude,
    });

    return res.status(StatusCodes.CREATED).json(task);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getAllTasks = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const parsedQuery = taskFilterQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errors: parsedQuery.error.issues.map((issue) => issue.message),
      });
    }

    const { teamId, status, priority, assigneeId } = parsedQuery.data;

    if (teamId) {
      const access = await requireTeamAccess(res, user.id, teamId);
      if (!access) return;
    }

    const tasks = await prisma.task.findMany({
      where: {
        team: {
          OR: [
            { members: { some: { userId: user.id } } },
            {
              organization: {
                members: {
                  some: {
                    userId: user.id,
                    role: { in: ["OWNER", "ADMIN"] },
                  },
                },
              },
            },
          ],
        },
        ...(teamId ? { teamId } : {}),
        ...(status ? { status: status as TaskStatus } : {}),
        ...(priority ? { priority: priority as TaskPriority } : {}),
        ...(assigneeId ? { assigneeId } : {}),
      },
      include: taskInclude,
      orderBy: { createdAt: "desc" },
    });

    return res.status(StatusCodes.OK).json(tasks);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getMyTasks = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const parsedQuery = taskFilterQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errors: parsedQuery.error.issues.map((issue) => issue.message),
      });
    }

    const { teamId, status, priority } = parsedQuery.data;

    const tasks = await prisma.task.findMany({
      where: {
        assigneeId: user.id,
        team: {
          organization: {
            members: {
              some: { userId: user.id },
            },
          },
        },
        ...(teamId ? { teamId } : {}),
        ...(status ? { status: status as TaskStatus } : {}),
        ...(priority ? { priority: priority as TaskPriority } : {}),
      },
      include: taskInclude,
      orderBy: { createdAt: "desc" },
    });

    return res.status(StatusCodes.OK).json(tasks);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getTasksByTeamId = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const teamId = getSingleParam(req.params.teamId);
    const access = await requireTeamAccess(res, user.id, teamId);
    if (!access) return;

    const parsedQuery = taskFilterQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errors: parsedQuery.error.issues.map((issue) => issue.message),
      });
    }

    const { status, priority, assigneeId } = parsedQuery.data;

    const tasks = await prisma.task.findMany({
      where: {
        teamId,
        ...(status ? { status: status as TaskStatus } : {}),
        ...(priority ? { priority: priority as TaskPriority } : {}),
        ...(assigneeId ? { assigneeId } : {}),
      },
      include: taskInclude,
      orderBy: { createdAt: "desc" },
    });

    return res.status(StatusCodes.OK).json(tasks);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getTaskById = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const task = await prisma.task.findUnique({
      where: { id },
      include: taskInclude,
    });

    if (!task) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const access = await requireTeamAccess(res, user.id, task.teamId);
    if (!access) return;

    return res.status(StatusCodes.OK).json(task);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const updateTask = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const existingTask = await prisma.task.findUnique({
      where: { id },
    });

    if (!existingTask) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const access = await requireTeamAccess(res, user.id, existingTask.teamId);
    if (!access) return;

    const { title, description, status, priority, assigneeId, dueDate } =
      req.body;

    const isTaskManager = hasTaskManagementRole(access);
    const hasRestrictedEdits =
      title !== undefined ||
      description !== undefined ||
      priority !== undefined ||
      assigneeId !== undefined ||
      dueDate !== undefined;

    if (!isTaskManager) {
      if (hasRestrictedEdits) {
        return res.status(StatusCodes.FORBIDDEN).json({
          error:
            "Only team leaders and organization owners or admins can edit tasks or change priority",
        });
      }
      if (status !== undefined && existingTask.assigneeId !== user.id) {
        return res.status(StatusCodes.FORBIDDEN).json({
          error:
            "Only the assigned member, team leaders, or organization owners/admins can change task status",
        });
      }
    }

    if (assigneeId !== undefined && assigneeId !== null) {
      const validAssignee = await ensureAssigneeInOrganization(
        res,
        assigneeId,
        access.team.organizationId,
      );
      if (!validAssignee) return;
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(priority !== undefined ? { priority } : {}),
        ...(assigneeId !== undefined ? { assigneeId } : {}),
        ...(dueDate !== undefined ? { dueDate } : {}),
      },
      include: taskInclude,
    });

    return res.status(StatusCodes.OK).json(task);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const updateTaskStatus = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const existingTask = await prisma.task.findUnique({
      where: { id },
    });

    if (!existingTask) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const access = await requireTeamAccess(res, user.id, existingTask.teamId);
    if (!access) return;

    if (!hasTaskManagementRole(access) && existingTask.assigneeId !== user.id) {
      return res.status(StatusCodes.FORBIDDEN).json({
        error:
          "Only the assigned member, team leaders, or organization owners/admins can change task status",
      });
    }

    const { status } = req.body;
    const task = await prisma.task.update({
      where: { id },
      data: { status },
      include: taskInclude,
    });

    return res.status(StatusCodes.OK).json(task);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const deleteTask = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const existingTask = await prisma.task.findUnique({
      where: { id },
    });

    if (!existingTask) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const access = await requireTeamAccess(res, user.id, existingTask.teamId, {
      requireManagement: true,
    });
    if (!access) return;

    await prisma.task.delete({
      where: { id },
    });

    return res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    return handleControllerError(res, error);
  }
};
