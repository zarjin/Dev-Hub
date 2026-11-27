import JWT from "jsonwebtoken";

export const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/auth/api/v1",
});

export interface TokenPayload {
  id: string;
  email: string;
  role: string;
}

const getSecret = (envKey: "JWT_ACCESS_TOKEN_SECRET" | "JWT_REFRESH_TOKEN_SECRET"): string => {
  const secret = process.env[envKey];
  if (!secret || secret.trim().length === 0) {
    throw new Error(`${envKey} is not configured`);
  }
  return secret;
};

const toTokenPayload = (payload: TokenPayload): TokenPayload => ({
  id: payload.id,
  email: payload.email,
  role: payload.role,
});

export const generateAccessToken = (payload: TokenPayload): string => {
  return JWT.sign(toTokenPayload(payload), getSecret("JWT_ACCESS_TOKEN_SECRET"), {
    algorithm: "HS256",
    expiresIn: "15m",
  });
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  return JWT.sign(toTokenPayload(payload), getSecret("JWT_REFRESH_TOKEN_SECRET"), {
    algorithm: "HS256",
    expiresIn: "7d",
  });
};

export const verifyAccessToken = (token: string): TokenPayload => {
  const decoded = JWT.verify(token, getSecret("JWT_ACCESS_TOKEN_SECRET"), {
    algorithms: ["HS256"],
  });
  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.id !== "string" ||
    typeof decoded.email !== "string" ||
    typeof decoded.role !== "string"
  ) {
    throw new JWT.JsonWebTokenError("Invalid access token payload");
  }
  return toTokenPayload(decoded as TokenPayload);
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  const decoded = JWT.verify(token, getSecret("JWT_REFRESH_TOKEN_SECRET"), {
    algorithms: ["HS256"],
  });
  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.id !== "string" ||
    typeof decoded.email !== "string" ||
    typeof decoded.role !== "string"
  ) {
    throw new JWT.JsonWebTokenError("Invalid refresh token payload");
  }
  return toTokenPayload(decoded as TokenPayload);
};
