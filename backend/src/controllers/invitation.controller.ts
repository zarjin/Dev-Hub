import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { z } from "zod";
import { prisma } from "../config/db";
import type { InvitationStatus, OrganizationRole } from "../generated/prisma";
import {
  getAuthUser,
  getSingleParam,
  handleControllerError,
  requireOrganizationRole,
  safeUserSelect,
} from "../utils/permissions";

const invitationInclude = {
  organization: {
    select: {
      id: true,
      name: true,
      description: true,
    },
  },
  sender: {
    select: safeUserSelect,
  },
} as const;

const invitationFilterQuerySchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "EXPIRED", "REVOKED"]).optional(),
});

export const createInvitation = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { email, organizationId, role, expiresInDays } = req.body as {
      email: string;
      organizationId: string;
      role: OrganizationRole;
      expiresInDays: number;
    };

    const access = await requireOrganizationRole(
      res,
      user.id,
      organizationId,
      ["OWNER", "ADMIN"],
    );
    if (!access) return;

    if (role === "OWNER" && access.membership.role !== "OWNER") {
      return res.status(StatusCodes.FORBIDDEN).json({
        error: "Only an organization owner can invite another owner",
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      const existingMember = await prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId: existingUser.id,
            organizationId,
          },
        },
      });
      if (existingMember) {
        return res.status(StatusCodes.CONFLICT).json({
          error: "User is already a member of this organization",
        });
      }
    }

    const now = new Date();
    const existingPending = await prisma.invitation.findFirst({
      where: {
        email,
        organizationId,
        status: "PENDING",
        expiresAt: { gt: now },
      },
    });
    if (existingPending) {
      return res.status(StatusCodes.CONFLICT).json({
        error: "An active invitation already exists for this email",
      });
    }

    const expiresAt = new Date(
      now.getTime() + expiresInDays * 24 * 60 * 60 * 1000,
    );

    const invitation = await prisma.invitation.create({
      data: {
        email,
        organizationId,
        senderId: user.id,
        role,
        expiresAt,
      },
      include: invitationInclude,
    });

    return res.status(StatusCodes.CREATED).json(invitation);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getMyInvitations = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const parsedQuery = invitationFilterQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errors: parsedQuery.error.issues.map((issue) => issue.message),
      });
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { email: true },
    });
    if (!currentUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const normalizedEmail = currentUser.email.trim().toLowerCase();
    const now = new Date();

    await prisma.invitation.updateMany({
      where: {
        email: normalizedEmail,
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    });

    const invitations = await prisma.invitation.findMany({
      where: {
        email: normalizedEmail,
        ...(parsedQuery.data.status
          ? { status: parsedQuery.data.status as InvitationStatus }
          : {}),
      },
      include: invitationInclude,
      orderBy: { createdAt: "desc" },
    });

    return res.status(StatusCodes.OK).json(invitations);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getOrganizationInvitations = async (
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

    const organizationId = getSingleParam(req.params.organizationId);
    const access = await requireOrganizationRole(
      res,
      user.id,
      organizationId,
      ["OWNER", "ADMIN"],
    );
    if (!access) return;

    const parsedQuery = invitationFilterQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errors: parsedQuery.error.issues.map((issue) => issue.message),
      });
    }

    const now = new Date();
    await prisma.invitation.updateMany({
      where: {
        organizationId,
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    });

    const invitations = await prisma.invitation.findMany({
      where: {
        organizationId,
        ...(parsedQuery.data.status
          ? { status: parsedQuery.data.status as InvitationStatus }
          : {}),
      },
      include: invitationInclude,
      orderBy: { createdAt: "desc" },
    });

    return res.status(StatusCodes.OK).json(invitations);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getInvitationById = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const invitation = await prisma.invitation.findUnique({
      where: { id },
      include: invitationInclude,
    });
    if (!invitation) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const [currentUser, membership] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: { email: true },
      }),
      prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId: user.id,
            organizationId: invitation.organizationId,
          },
        },
      }),
    ]);

    const isRecipient =
      currentUser?.email.trim().toLowerCase() ===
      invitation.email.trim().toLowerCase();
    const isOrgManager =
      membership?.role === "OWNER" || membership?.role === "ADMIN";

    if (!isRecipient && !isOrgManager) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
    }

    if (invitation.status === "PENDING" && invitation.expiresAt <= new Date()) {
      const expiredInvitation = await prisma.invitation.update({
        where: { id },
        data: { status: "EXPIRED" },
        include: invitationInclude,
      });
      return res.status(StatusCodes.OK).json(expiredInvitation);
    }

    return res.status(StatusCodes.OK).json(invitation);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const acceptInvitation = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const [currentUser, invitation] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: { id: true, email: true },
      }),
      prisma.invitation.findUnique({
        where: { id },
      }),
    ]);

    if (!currentUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    if (!invitation) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    if (
      invitation.email.trim().toLowerCase() !==
      currentUser.email.trim().toLowerCase()
    ) {
      return res.status(StatusCodes.FORBIDDEN).json({
        error: "This invitation is not addressed to your account",
      });
    }

    if (invitation.status === "REVOKED") {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: "Invitation has been revoked" });
    }

    if (invitation.status === "ACCEPTED") {
      return res
        .status(StatusCodes.CONFLICT)
        .json({ error: "Invitation has already been accepted" });
    }

    const now = new Date();
    if (invitation.status === "EXPIRED" || invitation.expiresAt <= now) {
      if (invitation.status === "PENDING") {
        await prisma.invitation.update({
          where: { id },
          data: { status: "EXPIRED" },
        });
      }
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: "Invitation has expired" });
    }

    const result = await prisma.$transaction(async (tx) => {
      const claimed = await tx.invitation.updateMany({
        where: {
          id,
          status: "PENDING",
          expiresAt: { gt: now },
        },
        data: { status: "ACCEPTED" },
      });

      if (claimed.count === 0) {
        return { conflict: "Invitation is no longer valid" as const };
      }

      const existingMembership = await tx.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId: currentUser.id,
            organizationId: invitation.organizationId,
          },
        },
      });

      const membership =
        existingMembership ??
        (await tx.organizationMember.create({
          data: {
            userId: currentUser.id,
            organizationId: invitation.organizationId,
            role: invitation.role,
          },
        }));

      const updatedInvitation = await tx.invitation.findUnique({
        where: { id },
        include: invitationInclude,
      });

      return { invitation: updatedInvitation, membership };
    });

    if ("conflict" in result) {
      return res
        .status(StatusCodes.CONFLICT)
        .json({ error: result.conflict });
    }

    return res.status(StatusCodes.OK).json(result);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const revokeInvitation = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const invitation = await prisma.invitation.findUnique({
      where: { id },
    });

    if (!invitation) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
    }

    const access = await requireOrganizationRole(
      res,
      user.id,
      invitation.organizationId,
      ["OWNER", "ADMIN"],
    );
    if (!access) return;

    if (invitation.status !== "PENDING") {
      return res.status(StatusCodes.BAD_REQUEST).json({
        error: `Cannot revoke an invitation with status ${invitation.status}`,
      });
    }

    const updated = await prisma.invitation.update({
      where: { id },
      data: { status: "REVOKED" },
      include: invitationInclude,
    });

    return res.status(StatusCodes.OK).json(updated);
  } catch (error) {
    return handleControllerError(res, error);
  }
};
