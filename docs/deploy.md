# Deploy without Docker — Vercel + Railway/Render + Supabase

This is the recommended submission path: a **public live URL**, no Docker required.

```
Browser → Vercel (Next.js apps/web)
              ↓  NEXT_PUBLIC_API_URL
         Railway/Render (Express apps/api + ingestion worker)
              ↓                    ↓
         Supabase Postgres      Supabase Storage
         (+ pgvector)           (private bucket)
```

## 1. Supabase (database + files)

1. Create a free project at [supabase.com](https://supabase.com).
2. **Database → Extensions** → enable **`vector`**.
3. **Project Settings → Database** → copy the URI into `DATABASE_URL`  
   (prefer the pooled connection string if offered).
4. **Project Settings → API** → copy:
   - Project URL → `SUPABASE_URL`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server only — never put in Vercel `NEXT_PUBLIC_*`)
5. Storage bucket `documents` is created automatically by the API on boot (private).  
   You can also create it manually under **Storage** as a **private** bucket named `documents`.

Run migrations once from your laptop (or let the API start command run them):

```bash
pnpm install
pnpm --filter @virallens/shared build
# .env has DATABASE_URL pointing at Supabase
pnpm db:migrate
```

## 2. API on Railway (or Render)

### Railway

1. New project → Deploy from GitHub (this repo).
2. Set **Root Directory** to repo root.
3. Use **Dockerfile** path: `apps/api/Dockerfile`.
4. Set environment variables (see table below).
5. Deploy → copy the public HTTPS URL, e.g. `https://virallens-api.up.railway.app`.

### Render

1. New **Web Service** from the same repo.
2. Build: `pnpm install && pnpm --filter @virallens/shared build && pnpm --filter @virallens/api build`
3. Start: `pnpm --filter @virallens/api db:migrate && pnpm --filter @virallens/api start`
4. Same env vars as Railway.

Confirm: `GET https://YOUR_API_HOST/health` → `{ "ok": true }`.

## 3. Web on Vercel

1. Import the GitHub repo in [vercel.com](https://vercel.com).
2. **Root Directory:** `apps/web`
3. Framework: Next.js (auto).
4. Env:
   - `NEXT_PUBLIC_API_URL` = `https://YOUR_API_HOST` (no trailing slash)
5. Deploy → copy the Vercel URL, e.g. `https://virallens-docs.vercel.app`.

## 4. Wire CORS / cookies

On the **API** host, set:

```
WEB_ORIGIN=https://virallens-docs.vercel.app
```

Add preview URLs if needed (comma-separated):

```
WEB_ORIGIN=https://virallens-docs.vercel.app,https://virallens-docs-git-main-you.vercel.app,http://localhost:3000
```

Production cookies use `Secure` + `SameSite=None` so the browser on Vercel can send the session cookie to the API host.

Then **redeploy the API**.

## 5. Environment checklist

| Variable | Where | Notes |
|----------|--------|------|
| `DATABASE_URL` | API | Supabase Postgres URI |
| `SESSION_SECRET` | API | Long random string |
| `STORAGE_SIGNING_SECRET` | API | Long random string |
| `STORAGE_BACKEND` | API | `supabase` |
| `SUPABASE_URL` | API | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | API | Service role (secret) |
| `SUPABASE_STORAGE_BUCKET` | API | `documents` |
| `WEB_ORIGIN` | API | Your Vercel URL(s) |
| `OPENAI_API_KEY` | API | Required for real answers |
| `AI_PROVIDER` | API | `openai` |
| `NODE_ENV` | API | `production` |
| `NEXT_PUBLIC_API_URL` | Vercel | API public HTTPS URL |

## 6. Smoke test for reviewers

1. Open the Vercel URL.
2. Sign up → upload a small PDF → wait until **Ready**.
3. Start a chat → ask a question answered by the PDF → open a citation.
4. Upload a new version → confirm answers follow the new file.
5. Delete the document.

## Local development (still no Docker)

Use the same Supabase project:

```bash
cp .env.example .env
# Fill DATABASE_URL, Supabase keys, OPENAI_API_KEY
# STORAGE_BACKEND=supabase   (or local if you prefer disk)
WEB_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000

pnpm install
pnpm --filter @virallens/shared build
pnpm db:migrate
pnpm dev
```
