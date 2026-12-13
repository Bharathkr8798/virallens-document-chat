import { apiFetch, apiStream, apiUpload, ApiError } from "./api";
import {
  normalizeCitations,
  normalizeConversation,
  normalizeConversationDetail,
  normalizeConversations,
  normalizeDocument,
  normalizeDocuments,
  normalizeMessage,
  normalizePreview,
  normalizeStats,
  statsFromDocuments,
} from "./normalize";
import type {
  ChatMessage,
  Citation,
  Conversation,
  DocumentItem,
  DocumentStats,
  PreviewInfo,
} from "./types";
import type { SSEMessage } from "./sse";

/* ----------------------------------------------------------------------------
 * Documents
 * -------------------------------------------------------------------------- */

export const DOCUMENTS_KEY = "/api/documents";

export function documentsKey(q?: string, status?: string) {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (status && status !== "all") p.set("status", status);
  p.set("limit", "100");
  return `${DOCUMENTS_KEY}?${p.toString()}`;
}

export async function listDocuments(key: string = documentsKey()): Promise<DocumentItem[]> {
  return normalizeDocuments(await apiFetch<unknown>(key));
}

export async function getDocument(id: string): Promise<DocumentItem> {
  return normalizeDocument(await apiFetch<unknown>(`/api/documents/${id}`));
}

export async function uploadDocument(
  file: File,
  opts: { onProgress?: (pct: number) => void; signal?: AbortSignal } = {},
): Promise<DocumentItem> {
  const form = new FormData();
  form.append("file", file);
  return normalizeDocument(await apiUpload<unknown>("/api/documents", form, opts));
}

export async function uploadVersion(
  documentId: string,
  file: File,
  opts: { onProgress?: (pct: number) => void; signal?: AbortSignal } = {},
): Promise<DocumentItem> {
  const form = new FormData();
  form.append("file", file);
  return normalizeDocument(await apiUpload<unknown>(`/api/documents/${documentId}/versions`, form, opts));
}

export async function deleteDocument(id: string): Promise<void> {
  await apiFetch<void>(`/api/documents/${id}`, { method: "DELETE" });
}

export async function getPreview(id: string, versionId?: string | null): Promise<PreviewInfo> {
  const qs = versionId ? `?versionId=${encodeURIComponent(versionId)}` : "";
  return normalizePreview(await apiFetch<unknown>(`/api/documents/${id}/preview-url${qs}`));
}

export const STATS_KEY = "/api/documents/stats";

/** Uses the stats endpoint when the API provides it; otherwise derives stats from the list. */
export async function getStats(): Promise<DocumentStats> {
  try {
    return normalizeStats(await apiFetch<unknown>(STATS_KEY));
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
      return statsFromDocuments(await listDocuments(documentsKey()));
    }
    throw err;
  }
}

/* ----------------------------------------------------------------------------
 * Chat
 * -------------------------------------------------------------------------- */

export const CONVERSATIONS_KEY = "/api/chat/conversations";

export async function listConversations(): Promise<Conversation[]> {
  return normalizeConversations(await apiFetch<unknown>(CONVERSATIONS_KEY));
}

export async function createConversation(input: { title?: string; documentIds?: string[] } = {}): Promise<Conversation> {
  const body: Record<string, unknown> = {};
  if (input.title) body.title = input.title;
  if (input.documentIds?.length) body.documentIds = input.documentIds;
  return normalizeConversation(await apiFetch<unknown>(CONVERSATIONS_KEY, { method: "POST", body }));
}

export async function getConversation(id: string) {
  return normalizeConversationDetail(await apiFetch<unknown>(`${CONVERSATIONS_KEY}/${id}`));
}

export async function deleteConversation(id: string): Promise<void> {
  await apiFetch<void>(`${CONVERSATIONS_KEY}/${id}`, { method: "DELETE" });
}

/** Removes all messages but keeps the conversation. */
export async function clearConversation(id: string): Promise<void> {
  await apiFetch<void>(`${CONVERSATIONS_KEY}/${id}/messages`, { method: "DELETE" });
}

export interface StreamHandlers {
  onToken: (text: string) => void;
  onCitations: (citations: Citation[]) => void;
  onDone: (final: ChatMessage | null) => void;
}

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return undefined;
  }
}

function tokenFrom(data: string): string {
  const j = parseJson(data);
  if (typeof j === "string") return j;
  if (j && typeof j === "object") {
    const o = j as Record<string, unknown>;
    for (const k of ["token", "text", "delta", "content"]) {
      if (typeof o[k] === "string") return o[k] as string;
    }
    return "";
  }
  return data; // raw text token
}

/**
 * Send a message and stream the assistant reply over SSE.
 *
 * Tolerated events:
 *   token | delta | message | chunk  -> text token  (JSON {token|text|delta|content} or raw text)
 *   citations | sources              -> final citations ({citations:[]} or [])
 *   done | complete | end            -> final message ({message} | message fields) — optional
 *   error                            -> {error:{message}} | {message}
 * Also falls back to a plain JSON response if the server does not stream.
 */
export async function sendMessage(
  conversationId: string,
  input: { content: string; documentIds?: string[] },
  handlers: StreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  let finalMessage: ChatMessage | null = null;
  let streamError: ApiError | null = null;

  const onEvent = (msg: SSEMessage) => {
    const name = msg.event.toLowerCase();
    if (msg.data === "[DONE]") return;
    switch (name) {
      case "token":
      case "delta":
      case "chunk":
      case "message": {
        const t = tokenFrom(msg.data);
        if (t) handlers.onToken(t);
        break;
      }
      case "citations":
      case "sources": {
        const citations = normalizeCitations(parseJson(msg.data));
        handlers.onCitations(citations);
        break;
      }
      case "done":
      case "complete":
      case "end":
      case "final": {
        const j = parseJson(msg.data);
        if (j && typeof j === "object") {
          const unwrapped = (j as Record<string, unknown>).data ?? j;
          const m = normalizeMessage(unwrapped);
          const citations = normalizeCitations((unwrapped as Record<string, unknown>).citations);
          finalMessage = { ...m, citations: m.citations.length ? m.citations : citations };
        }
        break;
      }
      case "error": {
        const j = parseJson(msg.data) as Record<string, unknown> | undefined;
        const inner = (j?.error ?? j) as Record<string, unknown> | string | undefined;
        const message =
          typeof inner === "string"
            ? inner
            : typeof inner?.message === "string"
              ? inner.message
              : msg.data || "The assistant ran into an error.";
        const code = typeof inner === "object" && typeof inner?.code === "string" ? inner.code : "STREAM_ERROR";
        streamError = new ApiError(500, code, message);
        break;
      }
      default:
        break; // meta / ping / unknown — ignore
    }
  };

  const result = await apiStream(
    `${CONVERSATIONS_KEY}/${conversationId}/messages`,
    { content: input.content, ...(input.documentIds?.length ? { documentIds: input.documentIds } : {}) },
    onEvent,
    signal,
  );

  if (streamError) throw streamError;

  if (result.json !== undefined) {
    // Non-streaming fallback: server returned the finished assistant message.
    const j = result.json as Record<string, unknown>;
    const assistantRaw = (j && typeof j === "object" && (j.assistantMessage ?? j.assistant ?? j.message)) || j;
    const m = normalizeMessage(assistantRaw);
    if (m.content) handlers.onToken(m.content);
    if (m.citations.length) handlers.onCitations(m.citations);
    finalMessage = m;
  }

  handlers.onDone(finalMessage);
}
