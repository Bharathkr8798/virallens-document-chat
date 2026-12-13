import { pool } from "../db/pool.js";

export interface ChunkRow {
  id: string;
  user_id: string;
  document_id: string;
  version_id: string;
  chunk_index: number;
  content: string;
  page_number: number | null;
  metadata: Record<string, unknown>;
  score?: number;
  document_name?: string;
}

export async function upsertChunk(input: {
  userId: string;
  documentId: string;
  versionId: string;
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  embedding: number[];
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const embeddingLiteral = `[${input.embedding.join(",")}]`;
  await pool.query(
    `INSERT INTO document_chunks
      (user_id, document_id, version_id, chunk_index, content, page_number, embedding, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7::vector,$8::jsonb)
     ON CONFLICT (version_id, chunk_index) DO UPDATE SET
       content = EXCLUDED.content,
       page_number = EXCLUDED.page_number,
       embedding = EXCLUDED.embedding,
       metadata = EXCLUDED.metadata`,
    [
      input.userId,
      input.documentId,
      input.versionId,
      input.chunkIndex,
      input.content,
      input.pageNumber,
      embeddingLiteral,
      JSON.stringify(input.metadata ?? {}),
    ],
  );
}

export async function deleteChunksForVersion(
  versionId: string,
  userId: string,
): Promise<void> {
  await pool.query(
    `DELETE FROM document_chunks WHERE version_id = $1 AND user_id = $2`,
    [versionId, userId],
  );
}

export async function searchChunks(input: {
  userId: string;
  embedding: number[];
  limit: number;
  documentIds?: string[];
}): Promise<ChunkRow[]> {
  const embeddingLiteral = `[${input.embedding.join(",")}]`;
  const params: unknown[] = [input.userId, embeddingLiteral, input.limit];
  let docFilter = "";
  if (input.documentIds && input.documentIds.length > 0) {
    params.push(input.documentIds);
    docFilter = `AND d.id = ANY($${params.length}::uuid[])`;
  }

  const result = await pool.query<ChunkRow>(
    `SELECT c.id, c.user_id, c.document_id, c.version_id, c.chunk_index,
            c.content, c.page_number, c.metadata,
            d.filename AS document_name,
            1 - (c.embedding <=> $2::vector) AS score
     FROM document_chunks c
     INNER JOIN documents d
       ON d.id = c.document_id
      AND d.user_id = c.user_id
      AND d.deleted_at IS NULL
      AND d.active_version_id = c.version_id
     WHERE c.user_id = $1
       ${docFilter}
     ORDER BY c.embedding <=> $2::vector
     LIMIT $3`,
    params,
  );
  return result.rows;
}

export async function getChunksByIds(
  ids: string[],
  userId: string,
): Promise<ChunkRow[]> {
  if (ids.length === 0) return [];
  const result = await pool.query<ChunkRow>(
    `SELECT c.*, d.filename AS document_name
     FROM document_chunks c
     INNER JOIN documents d ON d.id = c.document_id
     WHERE c.user_id = $1 AND c.id = ANY($2::uuid[])`,
    [userId, ids],
  );
  return result.rows;
}
