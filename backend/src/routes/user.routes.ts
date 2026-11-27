import { Router } from "express";
import { authorize } from "../middlewares/authorization.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
} from "../schemas/user.schema";
import {
  changePassword,
  deleteCurrentUser,
  getCurrentUser,
  getUserById,
  searchUsers,
  updateCurrentUser,
} from "../controllers/user.controller";

const userRouter = Router();

userRouter.get("/me", authorize, getCurrentUser);
userRouter.patch(
  "/me",
  authorize,
  validate(updateProfileSchema),
  updateCurrentUser,
);
userRouter.put(
  "/me",
  authorize,
  validate(updateProfileSchema),
  updateCurrentUser,
);
userRouter.patch(
  "/me/password",
  authorize,
  validate(changePasswordSchema),
  changePassword,
);
userRouter.delete(
  "/me",
  authorize,
  validate(deleteAccountSchema),
  deleteCurrentUser,
);
userRouter.get("/search", authorize, searchUsers);
userRouter.get("/:id", authorize, getUserById);

export default userRouter;
