# Demo script (≈3–4 minutes)

## Setup (before recording)

**Preferred:** open your deployed **Vercel URL** (see [deploy.md](./deploy.md)).

**Local:**

1. `cp .env.example .env` — set Supabase `DATABASE_URL`, storage keys, and `OPENAI_API_KEY`.
2. `pnpm install && pnpm db:migrate && pnpm dev`
3. Open `http://localhost:3000`

## Recording outline

### 1. Landing (15s)

- Show ViralLens branding and product purpose: chat with private documents with citations.
- Click **Get started** / Sign up.

### 2. Sign up (20s)

- Create an account with email + strong password.
- Land on dashboard with zero documents.

### 3. Upload + processing (40s)

- Open Documents → drag in a multi-page PDF with a clear factual sentence on page 2.
- Show processing status flip to **Ready**.

### 4. Ask a grounded question (45s)

- Start a chat, ask a question answered only by that PDF.
- Show streaming answer + citations (document name, page, excerpt).
- Click a citation → document viewer opens on that page.

### 5. Unsupported question (20s)

- Ask something unrelated to the corpus.
- Show the insufficient-evidence response (no fake citations).

### 6. Version replace (40s)

- Upload a new version that changes the factual sentence.
- After ready, ask the same question.
- Confirm the answer reflects the new version (old chunks not used).

### 7. Delete (20s)

- Delete the document.
- Confirm it disappears from the library and cannot be retrieved in chat.

### 8. Decision you’d defend hardest (30s)

> “We only activate a new document version after processing succeeds, and retrieval is strictly scoped to `active_version_id`. That matches the user need that answers must never mix old and new content — and a failed upload must not break the last good version.”

## Optional: AI mistake callout (for README / video VO)

Early AI-generated RAG code trusted model-emitted page numbers. We caught it in review and require citations to reference retrieved `chunkId`s validated server-side.
