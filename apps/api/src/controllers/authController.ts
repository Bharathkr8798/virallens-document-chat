import type { NextFunction, Request, Response } from "express";
import * as authService from "../services/auth/authService.js";

export async function signup(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.signup(req.body, res, {
      userAgent: req.get("user-agent") ?? undefined,
      ipAddress: req.ip,
    });
    res.status(201).json({ data: user });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.login(req.body, res, {
      userAgent: req.get("user-agent") ?? undefined,
      ipAddress: req.ip,
    });
    res.json({ data: user });
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.logout(req.sessionId, res);
    res.json({ data: { ok: true } });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await authService.me(req.user!) });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const user = await authService.updateProfile(req.user!.id, req.body);
    res.json({ data: user });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    await authService.changePassword(req.user!.id, req.body);
    res.json({ data: { ok: true, message: "Password updated. Please sign in again." } });
  } catch (error) {
    next(error);
  }
}

export async function sessions(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await authService.getSessions(req.user!.id) });
  } catch (error) {
    next(error);
  }
}
