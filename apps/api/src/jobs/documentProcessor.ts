import {
  activateVersion,
  markDocumentFailedIfNoActive,
  markVersionFailed,
  markVersionReady,
} from "../repositories/documents.js";
import { claimNextJob, completeJob, failJob } from "../repositories/jobs.js";
import { deleteChunksForVersion, upsertChunk } from "../repositories/chunks.js";
import { getVersionForUser } from "../repositories/documents.js";
import { extractDocument } from "../services/documents/parsing.js";
import { chunkPages } from "../services/documents/chunking.js";
import { embedTexts } from "../services/embeddings/embeddingsService.js";
import { readFile } from "../services/storage/index.js";

let timer: NodeJS.Timeout | null = null;
let running = false;

export function startDocumentWorker(intervalMs = 1500): void {
  if (timer) return;
  timer = setInterval(() => {
    void tick();
  }, intervalMs);
  void tick();
}

export function stopDocumentWorker(): void {
  if (timer) clearInterval(timer);
  timer = null;
}

async function tick(): Promise<void> {
  if (running) return;
  running = true;
  try {
    const job = await claimNextJob();
    if (!job) return;
    await processJob(job.id, job.user_id, job.document_id, job.version_id);
  } catch (error) {
    console.error("Worker tick failed", error);
  } finally {
    running = false;
  }
}

export async function processJob(
  jobId: string,
  userId: string,
  documentId: string,
  versionId: string,
): Promise<void> {
  try {
    const version = await getVersionForUser(versionId, userId);
    if (!version) {
      await failJob(jobId, "Version not found");
      return;
    }

    // Idempotent: clear previous chunks for this version before re-embed
    await deleteChunksForVersion(versionId, userId);

    const buffer = await readFile(version.storage_path);
    const extraction = await extractDocument(buffer, version.mime_type);
    if (!extraction.fullText.trim()) {
      throw new Error("No extractable text found in document");
    }

    const chunks = chunkPages(extraction.pages);
    if (chunks.length === 0) {
      throw new Error("Chunking produced no content");
    }

    const batchSize = 16;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const embeddings = await embedTexts(batch.map((c) => c.content));
      for (let j = 0; j < batch.length; j++) {
        const chunk = batch[j];
        await upsertChunk({
          userId,
          documentId,
          versionId,
          chunkIndex: chunk.chunkIndex,
          content: chunk.content,
          pageNumber: chunk.pageNumber,
          embedding: embeddings[j],
          metadata: { source: "ingestion" },
        });
      }
    }

    const pageCount = extraction.pages.length || null;
    await markVersionReady(versionId, pageCount);
    await activateVersion(documentId, versionId, version.original_filename);
    await completeJob(jobId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Processing failed";
    console.error(`Job ${jobId} failed:`, message);
    await markVersionFailed(versionId, message);
    await markDocumentFailedIfNoActive(documentId);
    await failJob(jobId, message);
  }
}
