import { API_URL } from "./config";
import { createSSEParser, type SSEMessage } from "./sse";

/**
 * Thin fetch wrapper for the ViralLens API.
 *
 * - Always sends cookies (`credentials: "include"`) — the API uses HTTP-only session cookies.
 * - Prefers `{ data: T }` success bodies and `{ error: { code, message } }` error bodies
 *   but tolerates bare payloads and `{ message }` / `{ error: "text" }` errors.
 */

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

export const UNAUTHORIZED_EVENT = "virallens:unauthorized";

export function resolveApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${API_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

function networkError(): ApiError {
  return new ApiError(
    0,
    "NETWORK_ERROR",
    "Can't reach the ViralLens API. Check your connection and that the API is running.",
  );
}

async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function toApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    const err = b.error;
    if (err && typeof err === "object") {
      const e = err as Record<string, unknown>;
      return new ApiError(
        status,
        typeof e.code === "string" ? e.code : `HTTP_${status}`,
        typeof e.message === "string" ? e.message : "Something went wrong.",
        e.details,
      );
    }
    if (typeof err === "string") return new ApiError(status, `HTTP_${status}`, err);
    if (typeof b.message === "string") return new ApiError(status, `HTTP_${status}`, b.message);
  }
  const fallback =
    status === 401
      ? "Your session has expired. Please sign in again."
      : status === 404
        ? "We couldn't find what you were looking for."
        : status === 429
          ? "Too many requests. Please wait a moment and try again."
          : status >= 500
            ? "The server hit an unexpected error. Please try again."
            : "Request failed.";
  return new ApiError(status, `HTTP_${status}`, fallback);
}

function unwrap<T>(body: unknown): T {
  if (body && typeof body === "object" && !Array.isArray(body) && "data" in (body as object)) {
    return (body as { data: T }).data;
  }
  return body as T;
}

function notifyUnauthorized(path: string, status: number) {
  if (status === 401 && typeof window !== "undefined" && !path.startsWith("/api/auth/")) {
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON body */
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export async function apiFetch<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json", ...opts.headers };
  let body: string | undefined;
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(resolveApiUrl(path), {
      method: opts.method ?? (body ? "POST" : "GET"),
      headers,
      body,
      credentials: "include",
      signal: opts.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw networkError();
  }

  const parsed = await parseBody(res);
  if (!res.ok) {
    notifyUnauthorized(path, res.status);
    throw toApiError(res.status, parsed);
  }
  return unwrap<T>(parsed);
}

/** Multipart upload with progress (fetch has no upload progress, so XHR). */
export function apiUpload<T>(
  path: string,
  form: FormData,
  opts: { onProgress?: (pct: number) => void; signal?: AbortSignal } = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", resolveApiUrl(path));
    xhr.withCredentials = true;
    xhr.setRequestHeader("Accept", "application/json");
    xhr.responseType = "text";

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) opts.onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(networkError());
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    xhr.onload = () => {
      let parsed: unknown;
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : undefined;
      } catch {
        parsed = xhr.responseText;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        opts.onProgress?.(100);
        resolve(unwrap<T>(parsed));
      } else {
        notifyUnauthorized(path, xhr.status);
        reject(toApiError(xhr.status, parsed));
      }
    };

    if (opts.signal) {
      if (opts.signal.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      opts.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    xhr.send(form);
  });
}

export interface StreamResult {
  /** Present when the server answered with plain JSON instead of an event stream. */
  json?: unknown;
}

/**
 * POST and consume a Server-Sent Events response.
 * Calls `onEvent` for every SSE message. If the server replies with JSON
 * (non-streaming fallback) the parsed body is returned in `json`.
 */
export async function apiStream(
  path: string,
  body: unknown,
  onEvent: (msg: SSEMessage) => void,
  signal?: AbortSignal,
): Promise<StreamResult> {
  let res: Response;
  try {
    res = await fetch(resolveApiUrl(path), {
      method: "POST",
      headers: { Accept: "text/event-stream", "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "include",
      signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw networkError();
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!res.ok) {
    notifyUnauthorized(path, res.status);
    throw toApiError(res.status, await parseBody(res));
  }

  if (!contentType.includes("text/event-stream") || !res.body) {
    return { json: unwrap(await parseBody(res)) };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSSEParser(onEvent);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.feed(decoder.decode(value, { stream: true }));
    }
    parser.feed(decoder.decode());
    parser.flush();
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw new ApiError(0, "STREAM_INTERRUPTED", "The connection was interrupted while streaming the answer.");
  }
  return {};
}
