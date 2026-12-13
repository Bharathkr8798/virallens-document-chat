import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";
import type { ObjectStorage } from "./types.js";

export class SupabaseObjectStorage implements ObjectStorage {
  private client: SupabaseClient;
  private bucket: string;

  constructor() {
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      throw new Error(
        "STORAGE_BACKEND=supabase requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
      );
    }
    this.client = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    this.bucket = env.supabaseStorageBucket;
  }

  async ensureReady(): Promise<void> {
    const { data: buckets, error: listError } = await this.client.storage.listBuckets();
    if (listError) {
      console.warn("Could not list storage buckets:", listError.message);
      return;
    }
    const exists = buckets?.some((b) => b.name === this.bucket);
    if (exists) return;

    const { error } = await this.client.storage.createBucket(this.bucket, {
      public: false,
      fileSizeLimit: env.maxUploadBytes,
    });
    if (error && !/already exists/i.test(error.message)) {
      console.warn("Could not create storage bucket:", error.message);
    }
  }

  async saveFile(
    relativePath: string,
    data: Buffer,
    contentType = "application/octet-stream",
  ): Promise<void> {
    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(relativePath, data, {
        contentType,
        upsert: true,
      });
    if (error) {
      throw new AppError(500, "STORAGE_UPLOAD_FAILED", error.message);
    }
  }

  async readFile(relativePath: string): Promise<Buffer> {
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .download(relativePath);
    if (error || !data) {
      throw new AppError(404, "FILE_NOT_FOUND", "Stored file not found");
    }
    const ab = await data.arrayBuffer();
    return Buffer.from(ab);
  }

  async deleteFile(relativePath: string): Promise<void> {
    const { error } = await this.client.storage
      .from(this.bucket)
      .remove([relativePath]);
    if (error) {
      console.warn("Storage delete warning:", error.message);
    }
  }
}
