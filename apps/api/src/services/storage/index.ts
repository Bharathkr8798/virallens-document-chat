import { env } from "../../config/env.js";
import { signPayload, verifySignedPayload } from "../../utils/crypto.js";
import { AppError } from "../../utils/errors.js";
import { LocalObjectStorage } from "./localStorage.js";
import { SupabaseObjectStorage } from "./supabaseStorage.js";
import type { ObjectStorage } from "./types.js";
export { buildStoragePath } from "./types.js";

let storage: ObjectStorage | null = null;

export function getStorage(): ObjectStorage {
  if (!storage) {
    storage =
      env.storageBackend === "supabase"
        ? new SupabaseObjectStorage()
        : new LocalObjectStorage();
  }
  return storage;
}

export async function ensureStorageRoot(): Promise<void> {
  await getStorage().ensureReady();
}

export async function saveFile(
  relativePath: string,
  data: Buffer,
  contentType?: string,
): Promise<void> {
  await getStorage().saveFile(relativePath, data, contentType);
}

export async function readFile(relativePath: string): Promise<Buffer> {
  return getStorage().readFile(relativePath);
}

export async function deleteFile(relativePath: string): Promise<void> {
  await getStorage().deleteFile(relativePath);
}

export function createPreviewToken(input: {
  userId: string;
  documentId: string;
  versionId: string;
  ttlMs?: number;
}): string {
  const ttl = input.ttlMs ?? 5 * 60 * 1000;
  return signPayload(
    JSON.stringify({
      userId: input.userId,
      documentId: input.documentId,
      versionId: input.versionId,
    }),
    env.storageSigningSecret,
    Date.now() + ttl,
  );
}

export function parsePreviewToken(token: string): {
  userId: string;
  documentId: string;
  versionId: string;
} {
  const payload = verifySignedPayload(token, env.storageSigningSecret);
  if (!payload) {
    throw new AppError(403, "INVALID_PREVIEW_TOKEN", "Preview link expired or invalid");
  }
  return JSON.parse(payload) as {
    userId: string;
    documentId: string;
    versionId: string;
  };
}
