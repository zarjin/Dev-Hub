import { Router } from "express";
import { authorize } from "../middlewares/authorization.middleware";
import {
  createTeam,
  getTeamsByOrganizationId,
  getTeamById,
  updateTeam,
  deleteTeam,
  getAllTeams,
  addUserToTeam,
  removeUserFromTeam,
} from "../controllers/team.controller";

const teamRouter = Router();

teamRouter.post("/organization/:id", authorize as any, createTeam);
teamRouter.get(
  "/organization/:organizationId",
  authorize as any,
  getTeamsByOrganizationId,
);
teamRouter.get("/", authorize as any, getAllTeams);
teamRouter.post("/members", authorize as any, addUserToTeam as any);
teamRouter.delete("/members", authorize as any, removeUserFromTeam as any);
teamRouter.get("/:id", authorize as any, getTeamById);
teamRouter.put("/:id", authorize as any, updateTeam);
teamRouter.delete("/:id", authorize as any, deleteTeam);

export default teamRouter;
