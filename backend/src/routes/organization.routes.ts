import { Router } from "express";
import { authorize } from "../middlewares/authorization.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  addOrganizationMemberSchema,
  createOrganizationSchema,
  removeOrganizationMemberSchema,
  updateOrganizationSchema,
} from "../schemas/organization.schema";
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

organizationRouter.post(
  "/",
  authorize,
  validate(createOrganizationSchema),
  createOrganization,
);
organizationRouter.get("/", authorize, getOrganizations);
organizationRouter.get("/:id", authorize, getOrganizationById);
organizationRouter.put(
  "/:id",
  authorize,
  validate(updateOrganizationSchema),
  updateOrganization,
);
organizationRouter.delete("/:id", authorize, deleteOrganization);
organizationRouter.post(
  "/:id/members",
  authorize,
  validate(addOrganizationMemberSchema),
  addMemberToOrganization,
);
organizationRouter.get("/:id/members", authorize, getMembersOfOrganization);
organizationRouter.delete(
  "/:id/members",
  authorize,
  validate(removeOrganizationMemberSchema),
  removeMemberFromOrganization,
);
organizationRouter.delete(
  "/:id/members/:userId",
  authorize,
  removeMemberFromOrganization,
);

export default organizationRouter;
