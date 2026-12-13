import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { findValidSession } from "../repositories/sessions.js";
import { findUserById } from "../repositories/users.js";
import { hashToken } from "../utils/crypto.js";
import { AppError } from "../utils/errors.js";

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = req.cookies?.[env.cookieName] as string | undefined;
    if (!token) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }
    const session = await findValidSession(hashToken(token));
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Session expired or invalid");
    }
    const user = await findUserById(session.user_id);
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "User not found");
    }
    req.user = user;
    req.sessionId = session.id;
    next();
  } catch (error) {
    next(error);
  }
}
