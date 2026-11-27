import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { prisma } from "../config/db";
import {
  getAuthUser,
  getSingleParam,
  handleControllerError,
  requireOrganizationRole,
} from "../utils/permissions";

export const createOrganization = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const { name, description } = req.body;

    const organization = await prisma.$transaction(async (tx) => {
      const createdOrg = await tx.organization.create({
        data: {
          name,
          description,
        },
      });

      await tx.organizationMember.create({
        data: {
          userId: user.id,
          organizationId: createdOrg.id,
          role: "OWNER",
        },
      });

      return createdOrg;
    });

    return res.status(StatusCodes.CREATED).json(organization);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getOrganizations = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const organizations = await prisma.organization.findMany({
      where: {
        members: {
          some: { userId: user.id },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.status(StatusCodes.OK).json(organizations);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const getOrganizationById = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const access = await requireOrganizationRole(res, user.id, id);
    if (!access) return;

    return res.status(StatusCodes.OK).json(access.organization);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const updateOrganization = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const access = await requireOrganizationRole(res, user.id, id, [
      "OWNER",
      "ADMIN",
    ]);
    if (!access) return;

    const { name, description } = req.body;
    const organization = await prisma.organization.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
      },
    });
    return res.status(StatusCodes.OK).json(organization);
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const deleteOrganization = async (req: Request, res: Response) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ error: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const id = getSingleParam(req.params.id);
    const access = await requireOrganizationRole(res, user.id, id, ["OWNER"]);
    if (!access) return;

    await prisma.organization.delete({
      where: { id },
    });
    return res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    return handleControllerError(res, error);
  }
};
