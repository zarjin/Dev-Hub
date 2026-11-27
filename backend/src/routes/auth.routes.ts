import express from "express";
import rateLimit from "express-rate-limit";
import {
  userRegister,
  userLogin,
  userLogout,
  generateNewAccessToken,
  checkAuthStatus,
} from "../controllers/auth.controller";
import { validate } from "../middlewares/validate.middleware";
import { registerSchema, loginSchema } from "../schemas/auth.schema";
import { authorize } from "../middlewares/authorization.middleware";

const authRoute = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

authRoute.post("/register", authLimiter, validate(registerSchema), userRegister);
authRoute.post("/login", authLimiter, validate(loginSchema), userLogin);
authRoute.post("/logout", authorize, userLogout);
authRoute.get("/refresh-token", authLimiter, generateNewAccessToken);
authRoute.get("/check-auth", authorize, checkAuthStatus);

export default authRoute;
