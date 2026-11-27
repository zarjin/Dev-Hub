import type { Request, Response } from "express";
import { prisma } from "../config/db";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { AuthenticatedRequest } from "../middlewares/authorization.middleware";

export const addMemberToOrganization = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const { organizationId } = req.body;
    const userId = req.user?.id as string;
    const organizationMember = await prisma.organizationMember.create({
      data: {
        organizationId,
        userId,
      },
    });
    res.status(StatusCodes.CREATED).json(organizationMember);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const getMembersOfOrganization = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const { organizationId } = req.params;
    const members = await prisma.organizationMember.findMany({
      where: {
        organizationId: Array.isArray(organizationId)
          ? organizationId[0]
          : organizationId,
      },
      include: {
        user: true,
      },
    });
    res.status(StatusCodes.OK).json(members);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const removeMemberFromOrganization = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const { organizationId } = req.body;
    const userId = req.user?.id;
    const organizationMember = await prisma.organizationMember.delete({
      where: {
        userId_organizationId: {
          userId,
          organizationId,
        },
      },
    });
    res.status(StatusCodes.OK).json(organizationMember);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};
