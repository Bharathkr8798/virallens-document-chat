export interface ObjectStorage {
  ensureReady(): Promise<void>;
  saveFile(relativePath: string, data: Buffer, contentType?: string): Promise<void>;
  readFile(relativePath: string): Promise<Buffer>;
  deleteFile(relativePath: string): Promise<void>;
}

/** Storage object keys always use forward slashes (S3 / Supabase compatible). */
export function buildStoragePath(
  userId: string,
  documentId: string,
  versionId: string,
  filename: string,
): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${userId}/${documentId}/${versionId}/${safe}`;
}
