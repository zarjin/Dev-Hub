import type { Request, Response, NextFunction } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";
import { verifyAccessToken } from "../utils/jwt";
import { TokenPayload } from "../utils/jwt";

export interface AuthenticatedRequest extends Request {
  user: TokenPayload;
}

export const authorize = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];
    if (!token) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ message: getReasonPhrase(StatusCodes.UNAUTHORIZED) });
    }

    const decodedToken = verifyAccessToken(token);
    if (!decodedToken) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ message: getReasonPhrase(StatusCodes.FORBIDDEN) });
    }
    req.user = decodedToken as TokenPayload;
    next();
  } catch (error) {
    console.error(error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ message: getReasonPhrase(status) });
  }
};
