# Architecture — ViralLens Document Chat

## Product

Multi-user SaaS: users register, upload private documents (PDF / DOCX / TXT), ask natural-language questions, and receive grounded answers with validated citations. Newer document versions activate only after successful processing. Deletion removes metadata, chunks, embeddings, and stored files.

## Final technology choices

| Layer | Choice | Why |
|-------|--------|-----|
| Monorepo | `pnpm` workspaces | Shared types, single install, clear app boundaries |
| Frontend | Next.js (App Router) + React + TypeScript + Tailwind + shadcn/ui + Lucide | Matches ViralLens JD / take-home stack |
| Backend | Express.js + TypeScript | Explicit REST API boundary; easier to reason about auth, uploads, SSE |
| Validation | Zod (shared package) | Same schemas on client/server |
| Database | PostgreSQL + **pgvector** via **Supabase** | Ownership FKs + vector search in one system; free hosted path for submission |
| Auth | Session cookies (HTTP-only, Secure, SameSite=None in prod) + bcrypt | Identity from server session; cross-origin ready for Vercel ↔ API host |
| Storage | `STORAGE_BACKEND=local\|supabase` behind signed preview URLs | Local disk for laptop; Supabase Storage for production (no Docker volume) |
| Jobs | DB-backed `processing_jobs` + in-process worker poller | Simple, durable, retryable on a long-running API host (Railway/Render) |
| LLM / embeddings | Configurable OpenAI-compatible provider (`OPENAI_API_KEY`, model envs) | Industry default; credentials stay on API only |
| Parsing | `pdf-parse` / `mammoth` / plain text | PDF pages, DOCX HTML→text, TXT; table text preserved where extractors expose it |
| Tests | Vitest (unit/integration) + Playwright (E2E) | JD-aligned |
| Infra | **Vercel (web) + Railway/Render (API) + Supabase** | No Docker required for demo or submission |

### Explicitly deferred (and why)

- Supabase Auth — custom session auth already meets the brief; avoids splitting identity across vendors.
- Redis / BullMQ — unnecessary until multi-instance workers.
- GraphQL — REST covers the product surface.
- Multi-tenant orgs / roles beyond owner — out of scope for first shippable version.
- Perfect table layout reconstruction — extractors yield text; we preserve tabular text when present, not pixel-perfect grids.
- Vercel-only serverless API — Express worker + uploads fit a small always-on Node host better.

## High-level diagram

```
┌────────────┐     HTTPS/JSON (+ SSE)     ┌────────────────────────────┐
│  Next.js   │ ◄────────────────────────► │  Express API               │
│  apps/web  │   cookie session           │  auth · documents · chat   │
└────────────┘                            │  preview · jobs worker     │
                                          └─────────┬──────────────────┘
                                                    │
                    ┌───────────────────────────────┼───────────────────┐
                    ▼                               ▼                   ▼
            ┌──────────────┐              ┌─────────────────┐   ┌────────────┐
            │ PostgreSQL   │              │ Private storage │   │ LLM /      │
            │ + pgvector   │              │ (volume / S3)   │   │ embeddings │
            └──────────────┘              └─────────────────┘   └────────────┘
```

## Repository layout

```
virallens-document-chat/   (workspace root)
  apps/web/                Next.js UI
  apps/api/                Express API + worker
  packages/shared/         Zod schemas, shared types, constants
  docs/                    architecture, design-system, security, decisions
  .cursor/rules/           AI coding rules used during build
  docker-compose.yml
```

## Backend module boundaries

- **controllers** — HTTP in/out only
- **services** — business rules (ownership, version activation, RAG orchestration)
- **repositories** — SQL / pgvector access; always filter by `user_id` from session
- **middleware** — auth, rate limit, validation, errors, security headers
- **jobs** — document ingestion pipeline (extract → chunk → embed → activate)

## Data model (summary)

- `users` — credentials + profile
- `sessions` — opaque session tokens (hashed at rest)
- `documents` — logical document; points at `active_version_id`
- `document_versions` — immutable file revisions + processing status
- `document_chunks` — text + `vector(1536)` + page metadata; scoped to version
- `conversations` / `messages` — chat history; citations JSON on assistant messages
- `processing_jobs` — async pipeline state, attempts, errors

Foreign keys + indexes on `(user_id)`, `(document_id, version_id)`, and IVFFlat / HNSW on embeddings.

## Document ingestion

1. Auth → validate MIME + magic bytes + size  
2. Store blob under `userId/docId/versionId/filename`  
3. Insert document + version (`processing`) + job  
4. Worker: extract → normalize → chunk (page-aware) → embed → upsert chunks idempotently (`version_id, chunk_index`)  
5. On success: set `documents.active_version_id` to the new version  
6. On failure: leave previous active version untouched; mark job/version `failed`

## RAG flow

1. Embed question  
2. Vector search filtered by `user_id` + `version_id IN (active versions)` + optional document IDs  
3. Rank / truncate context  
4. LLM with grounded system prompt (documents untrusted; no invented citations)  
5. Server validates citation IDs against retrieved chunk set before response  
6. Stream answer to client; persist message + citations

## Highest-risk areas

1. **Citation honesty** — model may invent pages; mitigated by server-side citation allow-list from retrieved chunks only.  
2. **Prompt injection via uploaded docs** — system prompt + separation of untrusted context + refusal when unsupported.  
3. **Version bleed** — retrieval must filter active version only; tests assert old chunks disappear from answers after activation.  
4. **Deletion completeness** — DB cascade + storage delete + idempotent retry; orphaned blobs if process crashes mid-delete (documented).  
5. **PDF table fidelity** — best-effort text extraction; complex layouts may lose structure.  
6. **Embedding/LLM cost & latency** — chunk budgets and top-k limits; streaming UX.  
7. **Auth/session hardening** — cookie flags, password hashing, ownership checks on every query.

## Deployment

- **Submission path (no Docker):** see [deploy.md](./deploy.md) — Vercel + Railway/Render + Supabase  
- **Local path:** same Supabase project + `pnpm dev`  
- Optional `docker-compose.yml` remains for contributors who prefer local Postgres, but it is **not** required
