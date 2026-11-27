import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { prisma } from "../config/db";
import type { TeamRole } from "../generated/prisma";
import {
  getAuthUser,
  getSingleParam,
  handleControllerError,
  isOrgAdminOrOwner,
  requireOrganizationRole,
  requireTeamAccess,
  safeUserSelect,
} from "../utils/permissions";

export const createTeam = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const organizationId = getSingleParam(req.params.id);
    const access = await requireOrganizationRole(res, user.id, organizationId, [
      "OWNER",
      "ADMIN",
    ]);
    if (!access) return;

    const { name, description } = req.body;
    const team = await prisma.team.create({
      data: {
        name,
        description,
        organizationId,
      },
    });
    return res.status(StatusCodes.CREATED).json(team);
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "A team with this name already exists in this organization",
    );
  }
};

export const getTeamsByOrganizationId = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const organizationId = getSingleParam(req.params.organizationId);
    const access = await requireOrganizationRole(res, user.id, organizationId);
    if (!access) return;

    const teams = await prisma.team.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
    });
    return res.status(StatusCodes.OK).json(teams);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getTeamById = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const team = await prisma.team.findUnique({
      where: { id },
    });
    if (!team) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const access = await requireOrganizationRole(
      res,
      user.id,
      team.organizationId,
    );
    if (!access) return;

    return res.status(StatusCodes.OK).json(team);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const updateTeam = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const access = await requireTeamAccess(res, user.id, id, {
      requireManagement: true,
    });
    if (!access) return;

    const { name, description } = req.body;
    const team = await prisma.team.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
      },
    });
    return res.status(StatusCodes.OK).json(team);
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "A team with this name already exists in this organization",
    );
  }
};

export const deleteTeam = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const access = await requireTeamAccess(res, user.id, id, {
      requireManagement: true,
    });
    if (!access) return;

    await prisma.team.delete({
      where: { id },
    });
    return res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getAllTeams = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const teams = await prisma.team.findMany({
      where: {
        organization: {
          members: {
            some: { userId: user.id },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.status(StatusCodes.OK).json(teams);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getTeamMembers = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const teamId = getSingleParam(req.params.id);
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });
    if (!team) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const access = await requireOrganizationRole(
      res,
      user.id,
      team.organizationId,
    );
    if (!access) return;

    const members = await prisma.teamMember.findMany({
      where: { teamId },
      include: {
        user: {
          select: safeUserSelect,
        },
      },
    });
    return res.status(StatusCodes.OK).json(members);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const addUserToTeam = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { teamId, userId: bodyUserId, role } = req.body as {
      teamId: string;
      userId?: string;
      role: TeamRole;
    };

    const access = await requireTeamAccess(res, user.id, teamId, {
      requireManagement: true,
    });
    if (!access) return;

    const targetUserId = bodyUserId ?? user.id;

    const targetOrgMember = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: targetUserId,
          organizationId: access.team.organizationId,
        },
      },
    });
    if (!targetOrgMember) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        error: "User must be a member of the organization before joining a team",
      });
    }

    const teamMember = await prisma.teamMember.create({
      data: {
        userId: targetUserId,
        teamId,
        role,
      },
      include: {
        user: {
          select: safeUserSelect,
        },
      },
    });
    return res.status(StatusCodes.CREATED).json(teamMember);
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "User is already a member of this team",
    );
  }
};

export const removeUserFromTeam = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { teamId, userId: bodyUserId } = req.body as {
      teamId: string;
      userId?: string;
    };
    const targetUserId = bodyUserId ?? user.id;

    const access = await requireTeamAccess(res, user.id, teamId);
    if (!access) return;

    const isOrgManager = isOrgAdminOrOwner(access.orgMembership.role);
    const isTeamLeader = access.teamMembership?.role === "LEADER";

    if (targetUserId !== user.id && !isOrgManager && !isTeamLeader) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    }

    const existingMembership = await prisma.teamMember.findUnique({
      where: {
        userId_teamId: {
          userId: targetUserId,
          teamId,
        },
      },
    });
    if (!existingMembership) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: "User is not a member of this team" });
    }

    const teamMember = await prisma.teamMember.delete({
      where: {
        userId_teamId: {
          userId: targetUserId,
          teamId,
        },
      },
    });
    return res.status(StatusCodes.OK).json(teamMember);
  } catch (error) {
    return handleControllerError(res, error);
  }
};
