import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";
import type { ObjectStorage } from "./types.js";

export class LocalObjectStorage implements ObjectStorage {
  async ensureReady(): Promise<void> {
    await fs.mkdir(env.storageDir, { recursive: true });
  }

  async saveFile(relativePath: string, data: Buffer): Promise<void> {
    const full = path.join(env.storageDir, ...relativePath.split("/"));
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }

  async readFile(relativePath: string): Promise<Buffer> {
    const full = path.join(env.storageDir, ...relativePath.split("/"));
    try {
      return await fs.readFile(full);
    } catch {
      throw new AppError(404, "FILE_NOT_FOUND", "Stored file not found");
    }
  }

  async deleteFile(relativePath: string): Promise<void> {
    const full = path.join(env.storageDir, ...relativePath.split("/"));
    try {
      await fs.unlink(full);
    } catch {
      // idempotent
    }
  }
}
