import type { Response } from "express";
import {
  changePasswordSchema,
  loginSchema,
  signupSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type LoginInput,
  type SignupInput,
  type UpdateProfileInput,
} from "@virallens/shared";
import { env } from "../../config/env.js";
import {
  createSession,
  deleteSession,
  deleteUserSessions,
  listUserSessions,
} from "../../repositories/sessions.js";
import {
  createUser,
  findUserByEmail,
  findUserById,
  publicUser,
  updateUserName,
  updateUserPassword,
  type UserRow,
} from "../../repositories/users.js";
import {
  createSessionToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "../../utils/crypto.js";
import { AppError } from "../../utils/errors.js";

const SESSION_DAYS = 14;

function setSessionCookie(res: Response, token: string): void {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: "/",
  });
}

export async function signup(
  raw: SignupInput,
  res: Response,
  meta: { userAgent?: string; ipAddress?: string },
) {
  const input = signupSchema.parse(raw);
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new AppError(409, "EMAIL_IN_USE", "An account with this email already exists");
  }
  const passwordHash = await hashPassword(input.password);
  const user = await createUser({
    email: input.email,
    passwordHash,
    name: input.name,
  });
  await issueSession(user, res, meta);
  return publicUser(user);
}

export async function login(
  raw: LoginInput,
  res: Response,
  meta: { userAgent?: string; ipAddress?: string },
) {
  const input = loginSchema.parse(raw);
  const user = await findUserByEmail(input.email);
  if (!user || !(await verifyPassword(input.password, user.password_hash))) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  await issueSession(user, res, meta);
  return publicUser(user);
}

async function issueSession(
  user: UserRow,
  res: Response,
  meta: { userAgent?: string; ipAddress?: string },
) {
  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await createSession({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt,
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
  });
  setSessionCookie(res, token);
}

export async function logout(sessionId: string | undefined, res: Response) {
  if (sessionId) await deleteSession(sessionId);
  clearSessionCookie(res);
}

export async function me(user: UserRow) {
  return publicUser(user);
}

export async function updateProfile(userId: string, raw: UpdateProfileInput) {
  const input = updateProfileSchema.parse(raw);
  const user = await updateUserName(userId, input.name);
  return publicUser(user);
}

export async function changePassword(userId: string, raw: ChangePasswordInput) {
  const input = changePasswordSchema.parse(raw);
  const user = await findUserById(userId);
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");
  if (!(await verifyPassword(input.currentPassword, user.password_hash))) {
    throw new AppError(400, "INVALID_PASSWORD", "Current password is incorrect");
  }
  await updateUserPassword(userId, await hashPassword(input.newPassword));
  await deleteUserSessions(userId);
}

export async function getSessions(userId: string) {
  return listUserSessions(userId);
}

// re-export for typing convenience
export type { ChangePasswordInput, UpdateProfileInput };
