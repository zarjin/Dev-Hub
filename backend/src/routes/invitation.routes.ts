import { Router } from "express";
import { authorize } from "../middlewares/authorization.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createInvitationSchema } from "../schemas/invitation.schema";
import {
  createInvitation,
  getMyInvitations,
  getOrganizationInvitations,
  getInvitationById,
  acceptInvitation,
  revokeInvitation,
} from "../controllers/invitation.controller";

const invitationRouter = Router();

invitationRouter.post(
  "/",
  authorize,
  validate(createInvitationSchema),
  createInvitation,
);
invitationRouter.get("/my", authorize, getMyInvitations);
invitationRouter.get(
  "/organization/:organizationId",
  authorize,
  getOrganizationInvitations,
);
invitationRouter.get("/:id", authorize, getInvitationById);
invitationRouter.post("/:id/accept", authorize, acceptInvitation);
invitationRouter.patch("/:id/revoke", authorize, revokeInvitation);
invitationRouter.delete("/:id", authorize, revokeInvitation);

export default invitationRouter;
