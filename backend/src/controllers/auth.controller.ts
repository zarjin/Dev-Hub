import type { Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import JWT from "jsonwebtoken";
import { hashPassword, verifyPassword } from "../utils/argon";
import {
  generateAccessToken,
  generateRefreshToken,
  type TokenPayload,
  verifyRefreshToken,
} from "../utils/jwt";
import { prisma } from "../config/db";
import {
  getAuthUser,
  handleControllerError,
  safeUserSelect,
} from "../utils/permissions";

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/auth/api/v1",
});

export const userRegister = async (req: Request, res: Response) => {
  try {
    const { fullname, username, email, password } = req.body;

    if (!username || !email || !password) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ message: getReasonPhrase(StatusCodes.BAD_REQUEST) });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsername = String(username).trim();

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: normalizedEmail }, { username: normalizedUsername }],
      },
      select: { id: true },
    });

    if (existingUser) {
      return res
        .status(StatusCodes.CONFLICT)
        .json({ message: "User with this email or username already exists" });
    }

    const hash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        ...(fullname !== undefined ? { fullname } : {}),
        username: normalizedUsername,
        email: normalizedEmail,
        password: hash,
      },
      select: safeUserSelect,
    });

    return res.status(StatusCodes.CREATED).json(user);
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "User with this email or username already exists",
    );
  }
};

export const userLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ message: getReasonPhrase(StatusCodes.BAD_REQUEST) });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      select: {
        ...safeUserSelect,
        password: true,
      },
    });

    if (!existingUser) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ message: "Invalid email or password" });
    }

    const isPasswordValid = await verifyPassword(existingUser.password, password);

    if (!isPasswordValid) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ message: "Invalid email or password" });
    }

    const payload: TokenPayload = {
      id: existingUser.id,
      email: existingUser.email,
      role: existingUser.role,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    res.cookie("refreshToken", refreshToken, {
      ...getRefreshCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const { password: _password, ...safeUser } = existingUser;
    return res.status(StatusCodes.OK).json({ user: safeUser, accessToken });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const userLogout = async (_req: Request, res: Response) => {
  try {
    res.clearCookie("refreshToken", getRefreshCookieOptions());
    return res
      .status(StatusCodes.OK)
      .json({ message: "Logged out successfully" });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

export const generateNewAccessToken = async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken || typeof refreshToken !== "string") {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ message: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const decoded = verifyRefreshToken(refreshToken);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ message: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const accessToken = generateAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });
    return res.status(StatusCodes.OK).json({ accessToken });
  } catch (error) {
    if (
      error instanceof JWT.JsonWebTokenError ||
      error instanceof JWT.TokenExpiredError ||
      error instanceof JWT.NotBeforeError
    ) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ message: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    return handleControllerError(res, error);
  }
};

export const checkAuthStatus = (req: Request, res: Response) => {
  const user = getAuthUser(req);
  if (!user) {
    return res
      .status(StatusCodes.UNAUTHORIZED)
      .json({ message: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
  }
  return res.status(StatusCodes.OK).json({ authenticated: true, user });
};
