import path from "node:path";
import dotenv from "dotenv";
import { DEFAULT_MAX_UPLOAD_BYTES } from "@virallens/shared";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV ?? "development";
const isProd = nodeEnv === "production";

/** Comma-separated allowlist, e.g. https://app.vercel.app,http://localhost:3000 */
function parseOrigins(raw: string | undefined, fallback: string): string[] {
  const value = raw?.trim() || fallback;
  return value
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

const webOrigins = parseOrigins(
  process.env.WEB_ORIGIN,
  "http://localhost:3000",
);

/** Exact WEB_ORIGIN match, plus https://*.vercel.app for hosted web deploys. */
export function isAllowedWebOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, "");
  if (webOrigins.includes(normalized)) return true;
  try {
    const url = new URL(normalized);
    return url.protocol === "https:" && url.hostname.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

export const env = {
  nodeEnv,
  host: process.env.API_HOST ?? "0.0.0.0",
  port: Number(process.env.API_PORT ?? process.env.PORT ?? 4000),
  databaseUrl: required(
    "DATABASE_URL",
    "postgresql://virallens:virallens@localhost:5432/virallens",
  ),
  webOrigins,
  /** Primary origin (first in list) — used for absolute links if needed */
  webOrigin: webOrigins[0],
  sessionSecret: required("SESSION_SECRET", "dev-session-secret-change-me"),
  storageBackend: (process.env.STORAGE_BACKEND ?? "local") as "local" | "supabase",
  storageDir: process.env.STORAGE_DIR
    ? path.resolve(process.env.STORAGE_DIR)
    : path.resolve(process.cwd(), "storage"),
  storageSigningSecret: required(
    "STORAGE_SIGNING_SECRET",
    "dev-storage-secret-change-me",
  ),
  supabaseUrl: process.env.SUPABASE_URL ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET ?? "documents",
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES ?? DEFAULT_MAX_UPLOAD_BYTES),
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiBaseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
  llmModel: process.env.LLM_MODEL ?? "gpt-4o-mini",
  embeddingModel: process.env.EMBEDDING_MODEL ?? "text-embedding-3-small",
  aiProvider: (process.env.AI_PROVIDER ?? "openai") as "openai" | "mock",
  cookieName: "vl_session",
  /**
   * Cross-site cookies (Vercel web ↔ Railway/Render API) need Secure + SameSite=None.
   * Force with COOKIE_SECURE=true when testing cross-origin locally over HTTPS tunnels.
   */
  cookieSecure:
    process.env.COOKIE_SECURE === "true" ||
    (process.env.COOKIE_SECURE !== "false" && isProd),
  cookieSameSite: (process.env.COOKIE_SAMESITE as "lax" | "none" | "strict" | undefined) ??
    (isProd ? "none" : "lax"),
  isProd,
};
