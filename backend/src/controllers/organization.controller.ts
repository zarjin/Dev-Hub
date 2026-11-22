import type { Request, Response } from "express";
import { prisma } from "../config/db";
import { StatusCodes, getReasonPhrase } from "http-status-codes";

export const createOrganization = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    const organization = await prisma.organization.create({
      data: {
        name,
        description,
      },
    });
    res.status(StatusCodes.CREATED).json(organization);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const getOrganizations = async (req: Request, res: Response) => {
  try {
    const organizations = await prisma.organization.findMany();
    res.status(StatusCodes.OK).json(organizations);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const getOrganizationById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const organization = await prisma.organization.findUnique({
      where: {
        id: Array.isArray(id) ? id[0] : id,
      },
    });
    if (!organization) {
      res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
      return;
    }
    res.status(StatusCodes.OK).json(organization);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const updateOrganization = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const organization = await prisma.organization.update({
      where: {
        id: Array.isArray(id) ? id[0] : id,
      },
      data: {
        name,
        description,
      },
    });
    res.status(StatusCodes.OK).json(organization);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const deleteOrganization = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.organization.delete({
      where: {
        id: Array.isArray(id) ? id[0] : id,
      },
    });
    res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};
