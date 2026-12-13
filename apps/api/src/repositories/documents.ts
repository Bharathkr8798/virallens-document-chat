import { pool } from "../db/pool.js";

export interface DocumentRow {
  id: string;
  user_id: string;
  filename: string;
  mime_type: string;
  status: string;
  active_version_id: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface VersionRow {
  id: string;
  document_id: string;
  user_id: string;
  version_number: number;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  file_size: string | number;
  status: string;
  error_message: string | null;
  page_count: number | null;
  created_at: Date;
  processed_at: Date | null;
}

export async function insertDocument(input: {
  userId: string;
  filename: string;
  mimeType: string;
}): Promise<DocumentRow> {
  const result = await pool.query<DocumentRow>(
    `INSERT INTO documents (user_id, filename, mime_type, status)
     VALUES ($1, $2, $3, 'processing')
     RETURNING *`,
    [input.userId, input.filename, input.mimeType],
  );
  return result.rows[0];
}

export async function insertVersion(input: {
  documentId: string;
  userId: string;
  versionNumber: number;
  storagePath: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
}): Promise<VersionRow> {
  const result = await pool.query<VersionRow>(
    `INSERT INTO document_versions
      (document_id, user_id, version_number, storage_path, original_filename, mime_type, file_size, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'processing')
     RETURNING *`,
    [
      input.documentId,
      input.userId,
      input.versionNumber,
      input.storagePath,
      input.originalFilename,
      input.mimeType,
      input.fileSize,
    ],
  );
  return result.rows[0];
}

export async function getDocumentForUser(
  documentId: string,
  userId: string,
): Promise<DocumentRow | null> {
  const result = await pool.query<DocumentRow>(
    `SELECT * FROM documents
     WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
    [documentId, userId],
  );
  return result.rows[0] ?? null;
}

export async function listDocumentsForUser(
  userId: string,
  opts: { q?: string; status?: string; limit: number; offset: number },
) {
  const params: unknown[] = [userId];
  const where = [`d.user_id = $1`, `d.deleted_at IS NULL`];
  if (opts.q) {
    params.push(`%${opts.q}%`);
    where.push(`d.filename ILIKE $${params.length}`);
  }
  if (opts.status) {
    params.push(opts.status);
    where.push(`d.status = $${params.length}`);
  }
  params.push(opts.limit, opts.offset);
  const result = await pool.query(
    `SELECT d.*,
            v.file_size,
            v.version_number,
            v.status AS version_status,
            v.error_message
     FROM documents d
     LEFT JOIN document_versions v ON v.id = d.active_version_id
     WHERE ${where.join(" AND ")}
     ORDER BY d.updated_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return result.rows;
}

export async function getDashboardStats(userId: string) {
  const result = await pool.query<{
    total: string;
    ready: string;
    processing: string;
    failed: string;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE deleted_at IS NULL)::text AS total,
       COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'ready')::text AS ready,
       COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'processing')::text AS processing,
       COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'failed')::text AS failed
     FROM documents WHERE user_id = $1`,
    [userId],
  );
  const row = result.rows[0];
  return {
    totalDocuments: Number(row.total),
    processedDocuments: Number(row.ready),
    processingDocuments: Number(row.processing),
    failedDocuments: Number(row.failed),
  };
}

export async function listVersions(documentId: string, userId: string) {
  const result = await pool.query<VersionRow>(
    `SELECT * FROM document_versions
     WHERE document_id = $1 AND user_id = $2
     ORDER BY version_number DESC`,
    [documentId, userId],
  );
  return result.rows;
}

export async function nextVersionNumber(documentId: string): Promise<number> {
  const result = await pool.query<{ max: number | null }>(
    `SELECT MAX(version_number) AS max FROM document_versions WHERE document_id = $1`,
    [documentId],
  );
  return (result.rows[0]?.max ?? 0) + 1;
}

export async function markVersionFailed(
  versionId: string,
  message: string,
): Promise<void> {
  await pool.query(
    `UPDATE document_versions
     SET status = 'failed', error_message = $2, processed_at = NOW()
     WHERE id = $1`,
    [versionId, message],
  );
}

export async function markVersionReady(
  versionId: string,
  pageCount: number | null,
): Promise<void> {
  await pool.query(
    `UPDATE document_versions
     SET status = 'ready', page_count = $2, processed_at = NOW(), error_message = NULL
     WHERE id = $1`,
    [versionId, pageCount],
  );
}

export async function activateVersion(
  documentId: string,
  versionId: string,
  filename: string,
): Promise<void> {
  await pool.query(
    `UPDATE documents
     SET active_version_id = $2,
         status = 'ready',
         filename = $3,
         updated_at = NOW()
     WHERE id = $1`,
    [documentId, versionId, filename],
  );
}

export async function markDocumentFailedIfNoActive(
  documentId: string,
): Promise<void> {
  await pool.query(
    `UPDATE documents
     SET status = 'failed', updated_at = NOW()
     WHERE id = $1 AND active_version_id IS NULL`,
    [documentId],
  );
}

export async function softDeleteDocument(
  documentId: string,
  userId: string,
): Promise<DocumentRow | null> {
  const result = await pool.query<DocumentRow>(
    `UPDATE documents
     SET deleted_at = NOW(), status = 'deleted', updated_at = NOW(), active_version_id = NULL
     WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
     RETURNING *`,
    [documentId, userId],
  );
  return result.rows[0] ?? null;
}

export async function hardDeleteDocumentData(
  documentId: string,
  userId: string,
): Promise<VersionRow[]> {
  const versions = await pool.query<VersionRow>(
    `SELECT * FROM document_versions WHERE document_id = $1 AND user_id = $2`,
    [documentId, userId],
  );
  await pool.query(
    `DELETE FROM document_chunks WHERE document_id = $1 AND user_id = $2`,
    [documentId, userId],
  );
  await pool.query(
    `DELETE FROM processing_jobs WHERE document_id = $1 AND user_id = $2`,
    [documentId, userId],
  );
  await pool.query(
    `DELETE FROM document_versions WHERE document_id = $1 AND user_id = $2`,
    [documentId, userId],
  );
  await pool.query(`DELETE FROM documents WHERE id = $1 AND user_id = $2`, [
    documentId,
    userId,
  ]);
  return versions.rows;
}

export async function getVersionForUser(
  versionId: string,
  userId: string,
): Promise<VersionRow | null> {
  const result = await pool.query<VersionRow>(
    `SELECT * FROM document_versions WHERE id = $1 AND user_id = $2`,
    [versionId, userId],
  );
  return result.rows[0] ?? null;
}
