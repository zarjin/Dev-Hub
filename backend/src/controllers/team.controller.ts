import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { prisma } from "../config/db";
import { AuthenticatedRequest } from "../middlewares/authorization.middleware";

export const createTeam = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const { id } = req.params;
    const team = await prisma.team.create({
      data: {
        name,
        organizationId: Array.isArray(id) ? id[0] : id,
      },
    });
    res.status(StatusCodes.CREATED).json(team);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const getTeamsByOrganizationId = async (req: Request, res: Response) => {
  try {
    const { organizationId } = req.params;
    const teams = await prisma.team.findMany({
      where: {
        organizationId: Array.isArray(organizationId)
          ? organizationId[0]
          : organizationId,
      },
    });
    res.status(StatusCodes.OK).json(teams);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const getTeamById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const team = await prisma.team.findUnique({
      where: {
        id: Array.isArray(id) ? id[0] : id,
      },
    });
    if (!team) {
      res
        .status(StatusCodes.NOT_FOUND)
        .json({ error: getReasonPhrase(StatusCodes.NOT_FOUND) });
      return;
    }
    res.status(StatusCodes.OK).json(team);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const updateTeam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const team = await prisma.team.update({
      where: {
        id: Array.isArray(id) ? id[0] : id,
      },
      data: {
        name,
      },
    });
    res.status(StatusCodes.OK).json(team);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const deleteTeam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.team.delete({
      where: {
        id: Array.isArray(id) ? id[0] : id,
      },
    });
    res.status(StatusCodes.NO_CONTENT).send({
      message: "Team deleted successfully",
    });
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const getAllTeams = async (req: Request, res: Response) => {
  try {
    const teams = await prisma.team.findMany();
    res.status(StatusCodes.OK).json(teams);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const addUserToTeam = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  try {
    const userId = req.user.id;

    const { teamId } = req.body;

    const teamMember = await prisma.teamMember.create({
      data: {
        userId,
        teamId,
      },
    });
    res.status(StatusCodes.CREATED).json(teamMember);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};

export const removeUserFromTeam = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user.id;
    const { teamId } = req.body;

    const teamMember = await prisma.teamMember.delete({
      where: {
        userId_teamId: {
          userId,
          teamId,
        },
      },
    });
    res.status(StatusCodes.OK).json(teamMember);
  } catch (error) {
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ error: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR) });
  }
};
