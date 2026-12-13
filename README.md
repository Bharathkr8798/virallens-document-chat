# ViralLens — Chat With Your Documents

Production-minded multi-user RAG SaaS: sign up, upload private PDF/DOCX/TXT files, ask questions in plain language, and get answers grounded in retrieved document evidence with **server-validated citations**.

Built as a ViralLens Full Stack Engineer take-home (TypeScript · Next.js · Express · PostgreSQL/pgvector).

## Live deployment (no Docker)

**Recommended for submission:** hosted stack with a public URL.

| Layer | Host |
|-------|------|
| Web UI | [Vercel](https://vercel.com) (`apps/web`) |
| API + worker | [Railway](https://railway.app) or [Render](https://render.com) (`apps/api`) |
| Postgres + pgvector + file storage | [Supabase](https://supabase.com) |

Step-by-step: **[docs/deploy.md](docs/deploy.md)**

After deploy, reviewers open your **Vercel URL**, sign up, upload a document, and chat.

## Local development (also no Docker)

Point the app at a free Supabase project (same as production):

```bash
cp .env.example .env
# Set DATABASE_URL, SUPABASE_*, SESSION_SECRET, STORAGE_SIGNING_SECRET, OPENAI_API_KEY
# STORAGE_BACKEND=supabase
pnpm install
pnpm --filter @virallens/shared build
pnpm db:migrate
pnpm dev
```

- Web: http://localhost:3000  
- API health: http://localhost:4000/health  

`STORAGE_BACKEND=local` works for files on disk during development; use `supabase` for anything you deploy.

## What it does

- Secure signup / login (HTTP-only session cookies, bcrypt passwords)
- Private document library with drag-and-drop upload
- Async ingestion: extract → chunk → embed → mark ready
- Conversational RAG with streaming answers
- Citations: document name, page, excerpt, open-in-viewer
- Version upload that activates only after successful processing
- Complete deletion of metadata, chunks, embeddings, and stored files
- Ownership isolation on every query

## Architecture

See [docs/architecture.md](docs/architecture.md), [docs/security.md](docs/security.md), [docs/design-system.md](docs/design-system.md), [docs/decisions.md](docs/decisions.md), and [docs/deploy.md](docs/deploy.md).

```
apps/web     Next.js App Router UI  → Vercel
apps/api     Express REST + worker  → Railway / Render
packages/shared   Zod schemas & shared types
```

## Environment

Copy `.env.example` → `.env`. Never commit secrets.

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Supabase Postgres connection |
| `SESSION_SECRET` | Cookie/session signing |
| `STORAGE_BACKEND` | `local` or `supabase` |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Private object storage (API only) |
| `STORAGE_SIGNING_SECRET` | Signed preview URLs |
| `WEB_ORIGIN` | Allowed browser origin(s), comma-separated |
| `OPENAI_API_KEY` | LLM + embeddings |
| `AI_PROVIDER` | `openai` or `mock` |
| `NEXT_PUBLIC_API_URL` | Browser → API base URL |

## Tests

```bash
pnpm test                 # unit / API tests
pnpm --filter @virallens/web test:e2e   # Playwright journey
```

## Demo

See [docs/demo-script.md](docs/demo-script.md) for the recording outline.

## AI tooling

Cursor rules live in [`.cursor/rules/`](.cursor/rules/).

### Example AI mistake (and how it was caught)

An early AI draft for the RAG response path accepted model-emitted page numbers as citations. That violates the product rule that a wrong answer with a fake source is worse than no answer. We caught it in architecture review against the take-home brief and changed the design so citations are **only** built from retrieved chunk rows (`chunkId` allow-list validated on the server). The model may stream prose freely; it cannot invent provenance in the API payload.

See also [docs/ai-mistake.md](docs/ai-mistake.md).

## Risks & limitations

- Scanned/image-only PDFs without OCR may yield empty extractions text.
- Complex table layouts are preserved as extracted text, not pixel-perfect grids.
- Fluent model paraphrases can still be wrong even with real citations — always open sources.
- If storage delete fails after DB commit, retries are idempotent; residual orphan blobs are possible under crash timing.
- Email verification and MFA are deferred.

## License

Private take-home submission — not for redistribution.
