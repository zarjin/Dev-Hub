import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import compression from "compression";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import { StatusCodes, getReasonPhrase } from "http-status-codes";

import authRoute from "./routes/auth.routes";
import organizationRouter from "./routes/organization.routes";
import teamRouter from "./routes/team.routes";
import taskRouter from "./routes/task.routes";
import invitationRouter from "./routes/invitation.routes";
import userRouter from "./routes/user.routes";

dotenv.config();

const app = express();

// Trust proxy (required when deployed behind a reverse proxy)
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// CORS Configuration
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : [];

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Security Middleware
app.use(helmet());

// Request Logger
app.use(morgan("dev"));

// Body Parser
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Cookie Parser
app.use(cookieParser());

// Compression
app.use(compression());

// Rate Limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use(limiter);

// Health Check
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Dev Hub API is running 🚀",
  });
});

// Routes
app.use("/auth/api/v1", authRoute);
app.use("/organization/api/v1", organizationRouter);
app.use("/team/api/v1", teamRouter);
app.use("/task/api/v1", taskRouter);
app.use("/invitation/api/v1", invitationRouter);
app.use("/user/api/v1", userRouter);

// 404 Handler
app.use((_req, res) => {
  res.status(StatusCodes.NOT_FOUND).json({
    success: false,
    message: "Route not found",
  });
});

// Error Handler
app.use(
  (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    if (
      err instanceof SyntaxError &&
      "status" in err &&
      (err as { status?: number }).status === 400
    ) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid JSON payload",
      });
    }

    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR),
    });
  },
);

export default app;
