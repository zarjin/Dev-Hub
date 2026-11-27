import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { prisma } from "../config/db";
import type { OrganizationRole } from "../generated/prisma";
import {
  getAuthUser,
  getSingleParam,
  handleControllerError,
  isOrgAdminOrOwner,
  requireOrganizationRole,
  safeUserSelect,
} from "../utils/permissions";

export const addMemberToOrganization = async (req: Request, res: Response) => {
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

    const { userId: targetUserId, role } = req.body as {
      userId: string;
      role: OrganizationRole;
    };

    if (role === "OWNER" && access.membership.role !== "OWNER") {
      return res.status(StatusCodes.FORBIDDEN).json({
        error: "Only an organization owner can assign the OWNER role",
      });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });
    if (!targetUser) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: "User not found" });
    }

    const organizationMember = await prisma.organizationMember.create({
      data: {
        organizationId,
        userId: targetUserId,
        role,
      },
      include: {
        user: {
          select: safeUserSelect,
        },
      },
    });
    return res.status(StatusCodes.CREATED).json(organizationMember);
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "User is already a member of this organization",
    );
  }
};

export const getMembersOfOrganization = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const organizationId = getSingleParam(req.params.id);
    const access = await requireOrganizationRole(res, user.id, organizationId);
    if (!access) return;

    const members = await prisma.organizationMember.findMany({
      where: { organizationId },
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

export const removeMemberFromOrganization = async (
  req: Request,
  res: Response,
) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const organizationId = getSingleParam(req.params.id);
    const access = await requireOrganizationRole(res, user.id, organizationId);
    if (!access) return;

    const paramUserId = getSingleParam(req.params.userId);
    const bodyUserId =
      typeof req.body?.userId === "string" ? req.body.userId.trim() : "";
    const targetUserId = paramUserId || bodyUserId || user.id;

    if (
      targetUserId !== user.id &&
      !isOrgAdminOrOwner(access.membership.role)
    ) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    }

    const targetMembership = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: targetUserId,
          organizationId,
        },
      },
    });

    if (!targetMembership) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: "Member not found in organization" });
    }

    if (
      targetMembership.role === "OWNER" &&
      access.membership.role !== "OWNER"
    ) {
      return res.status(StatusCodes.FORBIDDEN).json({
        error: "Only an organization owner can remove another owner",
      });
    }

    if (targetMembership.role === "OWNER") {
      const ownerCount = await prisma.organizationMember.count({
        where: { organizationId, role: "OWNER" },
      });
      if (ownerCount <= 1) {
        return res.status(StatusCodes.BAD_REQUEST).json({
          error: "Cannot remove the only owner of the organization",
        });
      }
    }

    const organizationMember = await prisma.organizationMember.delete({
      where: {
        userId_organizationId: {
          userId: targetUserId,
          organizationId,
        },
      },
    });
    return res.status(StatusCodes.OK).json(organizationMember);
  } catch (error) {
    return handleControllerError(res, error);
  }
};
