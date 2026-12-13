export type DocumentStatus =
  | "uploading"
  | "processing"
  | "ready"
  | "failed"
  | "deleted";

export type VersionStatus = "processing" | "ready" | "failed";

export type JobStatus = "pending" | "running" | "completed" | "failed";

export type MessageRole = "user" | "assistant" | "system";

export interface Citation {
  chunkId: string;
  documentId: string;
  versionId: string;
  documentName: string;
  pageNumber: number | null;
  excerpt: string;
  score?: number;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ApiSuccess<T> {
  data: T;
}
