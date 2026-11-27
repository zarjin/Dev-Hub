import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { prisma } from "../config/db";
import type { OrganizationRole, TeamRole } from "../generated/prisma";
import type { TokenPayload } from "./jwt";

export const safeUserSelect = {
  id: true,
  fullname: true,
  email: true,
  username: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const getSingleParam = (value: string | string[] | undefined): string => {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
};

export const getAuthUser = (req: Request): TokenPayload | null => {
  return req.user ?? null;
};

export const isOrgAdminOrOwner = (role: OrganizationRole): boolean => {
  return role === "OWNER" || role === "ADMIN";
};

export const requireOrganizationRole = async (
  res: Response,
  userId: string,
  organizationId: string,
  allowedRoles?: OrganizationRole[],
) => {
  if (!organizationId) {
    res
      .status(StatusCodes.BAD_REQUEST)
      .json({ error: "Organization ID is required" });
    return null;
  }

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
  });
  if (!organization) {
    res
      .status(StatusCodes.NOT_FOUND)
      .json({ error: "Organization not found" });
    return null;
  }

  const membership = await prisma.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId,
        organizationId,
      },
    },
  });
  if (!membership) {
    res
      .status(StatusCodes.FORBIDDEN)
      .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(membership.role)) {
    res
      .status(StatusCodes.FORBIDDEN)
      .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    return null;
  }

  return { organization, membership };
};

interface TeamAccessOptions {
  requireManagement?: boolean;
  allowedTeamRoles?: TeamRole[];
}

export const requireTeamAccess = async (
  res: Response,
  userId: string,
  teamId: string,
  options: TeamAccessOptions = {},
) => {
  if (!teamId) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: "Team ID is required" });
    return null;
  }

  const team = await prisma.team.findUnique({
    where: { id: teamId },
  });
  if (!team) {
    res.status(StatusCodes.NOT_FOUND).json({ error: "Team not found" });
    return null;
  }

  const [orgMembership, teamMembership] = await Promise.all([
    prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId,
          organizationId: team.organizationId,
        },
      },
    }),
    prisma.teamMember.findUnique({
      where: {
        userId_teamId: {
          userId,
          teamId,
        },
      },
    }),
  ]);

  if (!orgMembership) {
    res
      .status(StatusCodes.FORBIDDEN)
      .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    return null;
  }

  const isOrgManager = isOrgAdminOrOwner(orgMembership.role);

  if (options.requireManagement) {
    const isTeamLeader = teamMembership?.role === "LEADER";
    if (!isOrgManager && !isTeamLeader) {
      res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
      return null;
    }
  } else if (!isOrgManager && !teamMembership) {
    res
      .status(StatusCodes.FORBIDDEN)
      .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    return null;
  } else if (
    options.allowedTeamRoles &&
    !isOrgManager &&
    (!teamMembership || !options.allowedTeamRoles.includes(teamMembership.role))
  ) {
    res
      .status(StatusCodes.FORBIDDEN)
      .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    return null;
  }

  return { team, orgMembership, teamMembership };
};

export const handleControllerError = (
  res: Response,
  error: unknown,
  conflictMessage = "Resource already exists",
) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    if (code === "P2002") {
      return res.status(StatusCodes.CONFLICT).json({ error: conflictMessage });
    }
    if (code === "P2025") {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }
    if (code === "P2003") {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: "Invalid reference ID" });
    }
  }

  console.error(error);
  return res
    .status(StatusCodes.INTERNAL_SERVER_ERROR)
    .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
};
