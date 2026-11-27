import { Router } from "express";
import { authorize } from "../middlewares/authorization.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  addTeamMemberSchema,
  createTeamSchema,
  removeTeamMemberSchema,
  updateTeamSchema,
} from "../schemas/team.schema";
import {
  createTeam,
  getTeamsByOrganizationId,
  getTeamById,
  updateTeam,
  deleteTeam,
  getAllTeams,
  getTeamMembers,
  addUserToTeam,
  removeUserFromTeam,
} from "../controllers/team.controller";

const teamRouter = Router();

teamRouter.post(
  "/organization/:id",
  authorize,
  validate(createTeamSchema),
  createTeam,
);
teamRouter.get(
  "/organization/:organizationId",
  authorize,
  getTeamsByOrganizationId,
);
teamRouter.get("/", authorize, getAllTeams);
teamRouter.post(
  "/members",
  authorize,
  validate(addTeamMemberSchema),
  addUserToTeam,
);
teamRouter.delete(
  "/members",
  authorize,
  validate(removeTeamMemberSchema),
  removeUserFromTeam,
);
teamRouter.get("/:id/members", authorize, getTeamMembers);
teamRouter.get("/:id", authorize, getTeamById);
teamRouter.put("/:id", authorize, validate(updateTeamSchema), updateTeam);
teamRouter.delete("/:id", authorize, deleteTeam);

export default teamRouter;
