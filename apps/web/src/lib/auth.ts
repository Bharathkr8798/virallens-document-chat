import { apiFetch } from "./api";
import { normalizeSessions, normalizeUser } from "./normalize";
import type { SessionInfo, User } from "./types";

export const ME_KEY = "/api/auth/me";

export async function fetchMe(): Promise<User> {
  return normalizeUser(await apiFetch<unknown>("/api/auth/me"));
}

export async function login(input: { email: string; password: string }): Promise<User> {
  return normalizeUser(await apiFetch<unknown>("/api/auth/login", { method: "POST", body: input }));
}

export async function signup(input: { email: string; password: string; name: string }): Promise<User> {
  return normalizeUser(await apiFetch<unknown>("/api/auth/signup", { method: "POST", body: input }));
}

export async function logout(): Promise<void> {
  await apiFetch<void>("/api/auth/logout", { method: "POST", body: {} });
}

export async function updateProfile(input: { name: string }): Promise<User> {
  return normalizeUser(
    await apiFetch<unknown>("/api/auth/profile", { method: "PATCH", body: input }),
  );
}

export async function changePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
  await apiFetch<void>("/api/auth/change-password", { method: "POST", body: input });
}

/** Optional endpoint — callers should treat failures as "not available". */
export async function fetchSessions(): Promise<SessionInfo[]> {
  return normalizeSessions(await apiFetch<unknown>("/api/auth/sessions"));
}
