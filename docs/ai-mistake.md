# AI mistake example (submission requirement)

## What the AI proposed

During RAG response assembly, an early Cursor-generated draft attached citations by parsing free-form markers from the model output (for example `Source: Contract.pdf, p.12`) and accepting those page numbers as authoritative.

## Why it was wrong

The take-home brief is explicit: users make real decisions from these answers, and a wrong answer with a fabricated source is worse than no answer. Model-emitted page numbers are not evidence — they are hallucinations with formatting.

## How it was caught

Cross-check against:

1. The assignment user quote on provenance.
2. `docs/architecture.md` / `docs/security.md` requirements for server-validated citations.
3. The `.cursor/rules/rag-citations.mdc` rule written before implementation.

## Fix

Citations in API responses are constructed only from the retrieved chunk set for that turn:

- Each citation includes the real `chunkId`, `documentId`, `versionId`, `documentName`, `pageNumber`, and `excerpt` from the database row.
- Any model-proposed reference that does not map to a retrieved `chunkId` is dropped.
- If retrieval returns no chunks, the API returns an insufficient-evidence message and an empty citations array — it does not call the LLM to invent one.
