import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { z } from "zod";
import { prisma } from "../config/db";
import { hashPassword, verifyPassword } from "../utils/argon";
import { getRefreshCookieOptions } from "../utils/jwt";
import {
  getAuthUser,
  getSingleParam,
  handleControllerError,
  safeUserSelect,
} from "../utils/permissions";

const userSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, "Search query must be at least 2 characters")
    .max(100, "Search query must be at most 100 characters"),
});

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: safeUserSelect,
    });

    if (!user) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: "User not found" });
    }

    return res.status(StatusCodes.OK).json(user);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const updateCurrentUser = async (req: Request, res: Response) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { fullname, username, email, role } = req.body as {
      fullname?: string | null;
      username?: string;
      email?: string;
      role?:
        | "DEVELOPER"
        | "DESIGNER"
        | "BACKEND_DEVELOPER"
        | "FRONTEND_DEVELOPER"
        | "FULLSTACK_DEVELOPER";
    };

    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedUsername = username?.trim();
    const normalizedFullname =
      fullname === undefined
        ? undefined
        : fullname === null || fullname.trim().length === 0
          ? null
          : fullname.trim();

    if (normalizedEmail || normalizedUsername) {
      const conflictUser = await prisma.user.findFirst({
        where: {
          id: { not: authUser.id },
          OR: [
            ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
            ...(normalizedUsername ? [{ username: normalizedUsername }] : []),
          ],
        },
        select: { id: true },
      });

      if (conflictUser) {
        return res.status(StatusCodes.CONFLICT).json({
          error: "Email or username is already in use",
        });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        ...(normalizedFullname !== undefined
          ? { fullname: normalizedFullname }
          : {}),
        ...(normalizedUsername !== undefined
          ? { username: normalizedUsername }
          : {}),
        ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
        ...(role !== undefined ? { role } : {}),
      },
      select: safeUserSelect,
    });

    return res.status(StatusCodes.OK).json(updatedUser);
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Email or username is already in use",
    );
  }
};

export const changePassword = async (req: Request, res: Response) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const existingUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, password: true },
    });

    if (!existingUser) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: "User not found" });
    }

    const isMatch = await verifyPassword(
      existingUser.password,
      currentPassword,
    );
    if (!isMatch) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: "Current password is incorrect" });
    }

    if (currentPassword === newPassword) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        error: "New password must be different from your current password",
      });
    }

    const hashedPassword = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: authUser.id },
      data: { password: hashedPassword },
    });

    return res
      .status(StatusCodes.OK)
      .json({ message: "Password updated successfully" });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const deleteCurrentUser = async (req: Request, res: Response) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { password } = req.body as { password: string };

    const existingUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, password: true },
    });

    if (!existingUser) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: "User not found" });
    }

    const isPasswordValid = await verifyPassword(
      existingUser.password,
      password,
    );
    if (!isPasswordValid) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: "Password is incorrect" });
    }

    const ownedMemberships = await prisma.organizationMember.findMany({
      where: { userId: authUser.id, role: "OWNER" },
      select: { organizationId: true },
    });

    for (const membership of ownedMemberships) {
      const ownerCount = await prisma.organizationMember.count({
        where: {
          organizationId: membership.organizationId,
          role: "OWNER",
        },
      });
      if (ownerCount <= 1) {
        return res.status(StatusCodes.BAD_REQUEST).json({
          error:
            "Transfer ownership or delete organizations where you are the sole owner before deleting your account",
        });
      }
    }

    await prisma.user.delete({
      where: { id: authUser.id },
    });

    res.clearCookie("refreshToken", getRefreshCookieOptions());
    return res
      .status(StatusCodes.OK)
      .json({ message: "Account deleted successfully" });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const searchUsers = async (req: Request, res: Response) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const parsed = userSearchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errors: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const { q } = parsed.data;

    const users = await prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { fullname: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        fullname: true,
        username: true,
        email: true,
        role: true,
      },
      take: 10,
      orderBy: { username: "asc" },
    });

    return res.status(StatusCodes.OK).json(users);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const authUser = getAuthUser(req);
    if (!authUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    if (!id) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: "User ID is required" });
    }

    if (id !== authUser.id) {
      const sharedMembership = await prisma.organizationMember.findFirst({
        where: {
          userId: id,
          organization: {
            members: {
              some: { userId: authUser.id },
            },
          },
        },
        select: { id: true },
      });

      if (!sharedMembership) {
        return res
          .status(StatusCodes.FORBIDDEN)
          .json({ error: getReasonPhrase(StatusCodes.FORBIDDEN) });
      }
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: safeUserSelect,
    });

    if (!user) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: "User not found" });
    }

    return res.status(StatusCodes.OK).json(user);
  } catch (error) {
    return handleControllerError(res, error);
  }
};
