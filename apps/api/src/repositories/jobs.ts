import { pool } from "../db/pool.js";

export interface JobRow {
  id: string;
  user_id: string;
  document_id: string;
  version_id: string;
  status: string;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
}

export async function createJob(input: {
  userId: string;
  documentId: string;
  versionId: string;
}): Promise<JobRow> {
  const result = await pool.query<JobRow>(
    `INSERT INTO processing_jobs (user_id, document_id, version_id, status)
     VALUES ($1,$2,$3,'pending')
     RETURNING *`,
    [input.userId, input.documentId, input.versionId],
  );
  return result.rows[0];
}

export async function claimNextJob(): Promise<JobRow | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<JobRow>(
      `SELECT * FROM processing_jobs
       WHERE status = 'pending'
         AND attempts < max_attempts
       ORDER BY created_at ASC
       FOR UPDATE SKIP LOCKED
       LIMIT 1`,
    );
    const job = result.rows[0];
    if (!job) {
      await client.query("COMMIT");
      return null;
    }
    const updated = await client.query<JobRow>(
      `UPDATE processing_jobs
       SET status = 'running',
           attempts = attempts + 1,
           locked_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [job.id],
    );
    await client.query("COMMIT");
    return updated.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function completeJob(jobId: string): Promise<void> {
  await pool.query(
    `UPDATE processing_jobs
     SET status = 'completed', completed_at = NOW(), updated_at = NOW(), last_error = NULL
     WHERE id = $1`,
    [jobId],
  );
}

export async function failJob(jobId: string, error: string): Promise<void> {
  await pool.query(
    `UPDATE processing_jobs
     SET status = CASE WHEN attempts >= max_attempts THEN 'failed' ELSE 'pending' END,
         last_error = $2,
         locked_at = NULL,
         updated_at = NOW(),
         completed_at = CASE WHEN attempts >= max_attempts THEN NOW() ELSE NULL END
     WHERE id = $1`,
    [jobId, error],
  );
}
