import type {
  ChatMessage,
  Citation,
  Conversation,
  DocumentItem,
  DocumentStats,
  DocumentStatus,
  DocumentVersion,
  MessageRole,
  PreviewInfo,
  SessionInfo,
  User,
  VersionStatus,
} from "./types";
import { resolveApiUrl } from "./api";

/**
 * The API may return camelCase or snake_case fields. These normalizers turn whatever
 * we get into the stable UI shapes in ./types so components never care.
 */

type Rec = Record<string, unknown>;

const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);

function pick(o: Rec, ...keys: string[]): unknown {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
}
const str = (v: unknown): string | null => (typeof v === "string" ? v : typeof v === "number" ? String(v) : null);
const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
};
const iso = (v: unknown): string | null => {
  if (typeof v === "string") return v;
  if (v instanceof Date) return v.toISOString();
  return null;
};

export function toList(payload: unknown, ...keys: string[]): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (isRec(payload)) {
    for (const k of [...keys, "items", "data", "results"]) {
      if (Array.isArray(payload[k])) return payload[k] as unknown[];
    }
  }
  return [];
}

export function normalizeUser(raw: unknown): User {
  let r = isRec(raw) ? raw : {};
  if (isRec(r.user)) r = r.user;
  return {
    id: str(pick(r, "id", "userId", "user_id")) ?? "",
    email: str(r.email) ?? "",
    name: str(pick(r, "name", "displayName", "fullName")) ?? str(r.email)?.split("@")[0] ?? "",
    createdAt: iso(pick(r, "createdAt", "created_at")),
  };
}

const DOC_STATUSES: DocumentStatus[] = ["uploading", "processing", "ready", "failed", "deleted"];
function docStatus(v: unknown): DocumentStatus {
  const s = typeof v === "string" ? v.toLowerCase() : "";
  if (DOC_STATUSES.includes(s as DocumentStatus)) return s as DocumentStatus;
  if (s === "completed" || s === "processed" || s === "active") return "ready";
  if (s === "pending" || s === "queued" || s === "running") return "processing";
  if (s === "error") return "failed";
  return "processing";
}
function versionStatus(v: unknown): VersionStatus {
  const s = docStatus(v);
  return s === "ready" ? "ready" : s === "failed" ? "failed" : "processing";
}

export function normalizeVersion(raw: unknown, activeVersionId: string | null): DocumentVersion {
  const r = isRec(raw) ? raw : {};
  const id = str(r.id) ?? "";
  return {
    id,
    versionNumber: num(pick(r, "versionNumber", "version_number", "version")) ?? 1,
    status: versionStatus(r.status),
    originalFilename: str(pick(r, "originalFilename", "original_filename", "filename", "name")),
    sizeBytes: num(pick(r, "sizeBytes", "size_bytes", "fileSize", "file_size", "size")),
    pageCount: num(pick(r, "pageCount", "page_count", "pages")),
    errorMessage: str(pick(r, "errorMessage", "error_message", "error")),
    createdAt: iso(pick(r, "createdAt", "created_at")),
    processedAt: iso(pick(r, "processedAt", "processed_at")),
    isActive: typeof r.isActive === "boolean" ? r.isActive : !!activeVersionId && id === activeVersionId,
  };
}

export function normalizeDocument(raw: unknown): DocumentItem {
  const r = isRec(raw) ? (isRec(raw.document) ? raw.document : raw) : {};
  const activeVersionId = str(pick(r, "activeVersionId", "active_version_id"));
  const versionsRaw = Array.isArray(r.versions) ? r.versions : [];
  const versions = versionsRaw
    .map((v) => normalizeVersion(v, activeVersionId))
    .sort((a, b) => b.versionNumber - a.versionNumber);
  const active = versions.find((v) => v.isActive) ?? versions[0];

  return {
    id: str(r.id) ?? "",
    name: str(pick(r, "filename", "name", "title", "originalFilename", "original_filename")) ?? "Untitled document",
    mimeType: str(pick(r, "mimeType", "mime_type", "contentType")) ?? "",
    status: docStatus(r.status),
    activeVersionId,
    versionNumber:
      num(pick(r, "versionNumber", "version_number", "activeVersionNumber")) ?? active?.versionNumber ?? null,
    versionCount: num(pick(r, "versionCount", "version_count")) ?? (versions.length || null),
    sizeBytes: num(pick(r, "sizeBytes", "size_bytes", "fileSize", "file_size", "size")) ?? active?.sizeBytes ?? null,
    pageCount: num(pick(r, "pageCount", "page_count", "pages")) ?? active?.pageCount ?? null,
    errorMessage:
      str(pick(r, "errorMessage", "error_message", "error")) ??
      (docStatus(r.status) === "failed" ? (versions.find((v) => v.errorMessage)?.errorMessage ?? null) : null),
    createdAt: iso(pick(r, "createdAt", "created_at")),
    updatedAt: iso(pick(r, "updatedAt", "updated_at")),
    versions,
  };
}

export function normalizeDocuments(payload: unknown): DocumentItem[] {
  return toList(payload, "documents").map(normalizeDocument);
}

export function normalizeStats(raw: unknown): DocumentStats {
  const r = isRec(raw) ? (isRec(raw.stats) ? raw.stats : raw) : {};
  return {
    total: num(pick(r, "totalDocuments", "total", "documents")) ?? 0,
    processed: num(pick(r, "processedDocuments", "processed", "ready")) ?? 0,
    processing: num(pick(r, "processingDocuments", "processing")) ?? 0,
    failed: num(pick(r, "failedDocuments", "failed")) ?? 0,
  };
}

export function statsFromDocuments(docs: DocumentItem[]): DocumentStats {
  return {
    total: docs.length,
    processed: docs.filter((d) => d.status === "ready").length,
    processing: docs.filter((d) => d.status === "processing" || d.status === "uploading").length,
    failed: docs.filter((d) => d.status === "failed").length,
  };
}

export function normalizeCitation(raw: unknown): Citation | null {
  if (!isRec(raw)) return null;
  const documentId = str(pick(raw, "documentId", "document_id"));
  if (!documentId) return null;
  const score = num(raw.score);
  return {
    chunkId: str(pick(raw, "chunkId", "chunk_id", "id")) ?? `${documentId}:${str(pick(raw, "pageNumber", "page_number", "page")) ?? "x"}`,
    documentId,
    versionId: str(pick(raw, "versionId", "version_id")) ?? "",
    documentName: str(pick(raw, "documentName", "document_name", "filename", "name")) ?? "Document",
    pageNumber: num(pick(raw, "pageNumber", "page_number", "page")),
    excerpt: str(pick(raw, "excerpt", "content", "text", "snippet")) ?? "",
    ...(score != null ? { score } : {}),
  };
}

export function normalizeCitations(raw: unknown): Citation[] {
  const list = Array.isArray(raw) ? raw : isRec(raw) ? toList(raw, "citations", "sources") : [];
  return list.map(normalizeCitation).filter((c): c is Citation => c !== null);
}

const INSUFFICIENT_RE = /(could not find|couldn'?t find|can(?:no|')t find|unable to find|no)\s+(?:sufficient|enough|relevant)\s+(?:evidence|information|support)|insufficient evidence/i;

export function normalizeMessage(raw: unknown): ChatMessage {
  const r = isRec(raw) ? (isRec(raw.message) ? raw.message : raw) : {};
  const role = (str(r.role) ?? "assistant") as MessageRole;
  const content = str(pick(r, "content", "text")) ?? "";
  const citations = normalizeCitations(r.citations ?? r.sources);
  const meta = isRec(r.metadata) ? r.metadata : {};
  const flag = pick(r, "insufficientEvidence", "insufficient_evidence") ?? pick(meta, "insufficientEvidence", "insufficient_evidence");
  const insufficient =
    typeof flag === "boolean"
      ? flag
      : role === "assistant" && citations.length === 0 && INSUFFICIENT_RE.test(content);
  return {
    id: str(r.id) ?? `local-${Math.random().toString(36).slice(2)}`,
    role,
    content,
    citations,
    createdAt: iso(pick(r, "createdAt", "created_at")),
    insufficientEvidence: insufficient,
  };
}

export function normalizeConversation(raw: unknown): Conversation {
  const r = isRec(raw) ? (isRec(raw.conversation) ? raw.conversation : raw) : {};
  const ids = pick(r, "documentIds", "document_ids");
  return {
    id: str(r.id) ?? "",
    title: str(r.title)?.trim() || "New conversation",
    documentIds: Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [],
    createdAt: iso(pick(r, "createdAt", "created_at")),
    updatedAt: iso(pick(r, "updatedAt", "updated_at")),
    messageCount: num(pick(r, "messageCount", "message_count")),
    lastMessage: str(pick(r, "lastMessage", "last_message", "preview")),
  };
}

export function normalizeConversations(payload: unknown): Conversation[] {
  return toList(payload, "conversations").map(normalizeConversation);
}

export function normalizeConversationDetail(raw: unknown): { conversation: Conversation; messages: ChatMessage[] } {
  const r = isRec(raw) ? raw : {};
  const conversation = normalizeConversation(isRec(r.conversation) ? r.conversation : r);
  const messages = toList(r.messages ?? (isRec(r.conversation) ? r.conversation.messages : undefined), "messages")
    .map(normalizeMessage)
    .filter((m) => m.role !== "system");
  return { conversation, messages };
}

export function normalizePreview(raw: unknown): PreviewInfo {
  const r = isRec(raw) ? raw : typeof raw === "string" ? { url: raw } : {};
  const url = str(pick(r, "url", "previewUrl", "signedUrl", "href")) ?? "";
  return {
    url: url ? resolveApiUrl(url) : "",
    expiresAt: iso(pick(r, "expiresAt", "expires_at")),
    mimeType: str(pick(r, "mimeType", "mime_type", "contentType")),
  };
}

export function normalizeSessions(payload: unknown): SessionInfo[] {
  return toList(payload, "sessions").map((raw) => {
    const r = isRec(raw) ? raw : {};
    return {
      id: str(r.id) ?? "",
      userAgent: str(pick(r, "userAgent", "user_agent")),
      ipAddress: str(pick(r, "ipAddress", "ip_address", "ip")),
      createdAt: iso(pick(r, "createdAt", "created_at")),
      expiresAt: iso(pick(r, "expiresAt", "expires_at")),
      current: pick(r, "current", "isCurrent") === true,
    };
  });
}
