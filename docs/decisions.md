# Engineering decisions & trade-offs

## Decisions we would defend in review

### 1. pgvector inside Postgres (not a separate vector DB)

Keeps ownership filters, transactions, and deletion cascades in one place. Cross-user isolation is a SQL `WHERE user_id = $1` concern, not an application afterthought. Pinecone would add network hops and a second tenancy model for little gain at this scale.

### 2. Activate new versions only after successful processing

Matches the user quote: answers must not come from the old file once a new version is ready — and must not break if the new file fails. Retrieval always joins `documents.active_version_id`.

### 3. Server-validated citations

The LLM may propose citation markers; the API only persists/returns citations that map to chunks actually retrieved for that turn. Invented page numbers cannot appear in the API response.

### 4. Session cookies over JWT-in-localStorage

HTTP-only cookies avoid XSS exfiltration of bearer tokens. Identity is never read from request bodies.

### 5. DB-backed job queue (no Redis)

Enough for a single API worker process in Docker Compose. Jobs are durable across restarts; idempotent chunk upserts make retries safe.

### 6. Local private storage volume by default

Enables `docker compose up` without cloud accounts. Storage is behind an interface so S3/Supabase can replace the adapter later.

## What we chose not to build (yet)

| Item | Reason |
|------|--------|
| Team / org sharing | Not in take-home problem statement; expands authz surface |
| OCR for scanned PDFs | Time + quality risk; document as limitation |
| Fine-grained RBAC | Owner-only model is sufficient |
| GraphQL | REST maps cleanly to resources |
| Mobile native apps | Web-responsive is enough |
| Email verification | Local demo UX; noted as production follow-up |

## Biggest product risks

1. Users trusting fluent wrong answers — mitigated by citations + insufficiency messaging, not eliminated.  
2. Adversarial documents attempting prompt injection.  
3. Large PDFs exhausting memory/time — mitigated by size limits and chunk budgets.  
4. Incomplete deletion if storage delete fails after DB commit — worker retries; README documents residual blob risk.

## AI tooling note

Built with Cursor. Rules live in `.cursor/rules/`. See README for an example of an AI mistake caught during implementation (citation IDs must be server-validated; early drafts trusted model-emitted page numbers).
