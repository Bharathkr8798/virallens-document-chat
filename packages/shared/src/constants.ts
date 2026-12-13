export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
] as const;

export const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt"] as const;

export const DEFAULT_MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export const EMBEDDING_DIMENSIONS = 1536;

export const CHUNK_TARGET_CHARS = 1200;
export const CHUNK_OVERLAP_CHARS = 200;
export const RAG_TOP_K = 8;
export const RAG_MAX_CONTEXT_CHARS = 12000;

export const PASSWORD_MIN_LENGTH = 8;
