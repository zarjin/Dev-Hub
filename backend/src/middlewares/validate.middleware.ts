import type { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";

export const validate = (schema: z.ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errors: result.error.issues.map((issue) => issue.message),
      });
    }

    req.body = result.data;
    next();
  };
};
