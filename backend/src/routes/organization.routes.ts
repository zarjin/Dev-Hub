import { Router } from "express";
import { authorize } from "../middlewares/authorization.middleware";
import {
  createOrganization,
  getOrganizationById,
  getOrganizations,
  updateOrganization,
  deleteOrganization,
} from "../controllers/organization.controller";
import {
  addMemberToOrganization,
  getMembersOfOrganization,
  removeMemberFromOrganization,
} from "../controllers/organizationMember.controller";

const organizationRouter = Router();

organizationRouter.post("/", authorize as any, createOrganization);
organizationRouter.get("/", authorize as any, getOrganizations);
organizationRouter.get("/:id", authorize as any, getOrganizationById);
organizationRouter.put("/:id", authorize as any, updateOrganization);
organizationRouter.delete("/:id", authorize as any, deleteOrganization);
organizationRouter.post(
  "/:id/members",
  authorize as any,
  addMemberToOrganization as any,
);
organizationRouter.get(
  "/:id/members",
  authorize as any,
  getMembersOfOrganization as any,
);
organizationRouter.delete(
  "/:id/members",
  authorize as any,
  removeMemberFromOrganization as any,
);

export default organizationRouter;
