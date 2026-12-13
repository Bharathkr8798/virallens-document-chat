import { documentListQuerySchema } from "@virallens/shared";
import {
  activateVersion,
  getDashboardStats,
  getDocumentForUser,
  getVersionForUser,
  hardDeleteDocumentData,
  insertDocument,
  insertVersion,
  listDocumentsForUser,
  listVersions,
  markDocumentFailedIfNoActive,
  markVersionFailed,
  markVersionReady,
  nextVersionNumber,
  softDeleteDocument,
} from "../../repositories/documents.js";
import { createJob } from "../../repositories/jobs.js";
import { deleteChunksForVersion } from "../../repositories/chunks.js";
import { AppError } from "../../utils/errors.js";
import { validateUpload } from "./fileValidation.js";
import {
  buildStoragePath,
  createPreviewToken,
  deleteFile,
  saveFile,
} from "../storage/index.js";

export async function uploadNewDocument(input: {
  userId: string;
  file: Express.Multer.File;
}) {
  const { mimeType } = await validateUpload({
    originalname: input.file.originalname,
    mimetype: input.file.mimetype,
    size: input.file.size,
    buffer: input.file.buffer,
  });

  const document = await insertDocument({
    userId: input.userId,
    filename: input.file.originalname,
    mimeType,
  });

  const version = await insertVersion({
    documentId: document.id,
    userId: input.userId,
    versionNumber: 1,
    storagePath: "pending",
    originalFilename: input.file.originalname,
    mimeType,
    fileSize: input.file.size,
  });

  const storagePath = buildStoragePath(
    input.userId,
    document.id,
    version.id,
    input.file.originalname,
  );
  await saveFile(storagePath, input.file.buffer, mimeType);

  // patch storage path
  const { pool } = await import("../../db/pool.js");
  await pool.query(
    `UPDATE document_versions SET storage_path = $2 WHERE id = $1`,
    [version.id, storagePath],
  );

  await createJob({
    userId: input.userId,
    documentId: document.id,
    versionId: version.id,
  });

  return serializeDocument(document, {
    file_size: input.file.size,
    version_number: 1,
    version_status: "processing",
  });
}

export async function uploadNewVersion(input: {
  userId: string;
  documentId: string;
  file: Express.Multer.File;
}) {
  const document = await getDocumentForUser(input.documentId, input.userId);
  if (!document) {
    throw new AppError(404, "NOT_FOUND", "Document not found");
  }

  const { mimeType } = await validateUpload({
    originalname: input.file.originalname,
    mimetype: input.file.mimetype,
    size: input.file.size,
    buffer: input.file.buffer,
  });

  const versionNumber = await nextVersionNumber(document.id);
  const version = await insertVersion({
    documentId: document.id,
    userId: input.userId,
    versionNumber,
    storagePath: "pending",
    originalFilename: input.file.originalname,
    mimeType,
    fileSize: input.file.size,
  });

  const storagePath = buildStoragePath(
    input.userId,
    document.id,
    version.id,
    input.file.originalname,
  );
  await saveFile(storagePath, input.file.buffer, mimeType);

  const { pool } = await import("../../db/pool.js");
  await pool.query(
    `UPDATE document_versions SET storage_path = $2 WHERE id = $1`,
    [version.id, storagePath],
  );
  await pool.query(
    `UPDATE documents SET status = 'processing', updated_at = NOW() WHERE id = $1`,
    [document.id],
  );

  await createJob({
    userId: input.userId,
    documentId: document.id,
    versionId: version.id,
  });

  return {
    documentId: document.id,
    version: serializeVersion(version),
  };
}

export async function listDocuments(
  userId: string,
  query: Record<string, unknown>,
) {
  const parsed = documentListQuerySchema.parse(query);
  const rows = await listDocumentsForUser(userId, parsed);
  return rows.map((row) => serializeDocument(row, row));
}

export async function getDocument(userId: string, documentId: string) {
  const document = await getDocumentForUser(documentId, userId);
  if (!document) throw new AppError(404, "NOT_FOUND", "Document not found");
  const versions = await listVersions(documentId, userId);
  const active = versions.find((v) => v.id === document.active_version_id);
  return {
    ...serializeDocument(
      document,
      active
        ? {
            file_size: active.file_size,
            version_number: active.version_number,
            version_status: active.status,
            error_message: active.error_message,
          }
        : null,
    ),
    versions: versions.map(serializeVersion),
  };
}

export async function getDocumentStatus(userId: string, documentId: string) {
  const document = await getDocumentForUser(documentId, userId);
  if (!document) throw new AppError(404, "NOT_FOUND", "Document not found");
  const versions = await listVersions(documentId, userId);
  const active = versions.find((v) => v.id === document.active_version_id);
  const latest = versions[0];
  return {
    id: document.id,
    status: document.status,
    activeVersionId: document.active_version_id,
    activeVersionStatus: active?.status ?? null,
    latestVersionStatus: latest?.status ?? null,
    latestError: latest?.error_message ?? null,
  };
}

export async function getVersions(userId: string, documentId: string) {
  const document = await getDocumentForUser(documentId, userId);
  if (!document) throw new AppError(404, "NOT_FOUND", "Document not found");
  const versions = await listVersions(documentId, userId);
  return versions.map(serializeVersion);
}

export async function deleteDocument(userId: string, documentId: string) {
  const document = await softDeleteDocument(documentId, userId);
  if (!document) throw new AppError(404, "NOT_FOUND", "Document not found");

  const versions = await hardDeleteDocumentData(documentId, userId);
  for (const version of versions) {
    await deleteChunksForVersion(version.id, userId);
    await deleteFile(version.storage_path);
  }
  return { deleted: true, id: documentId };
}

export async function dashboard(userId: string) {
  const stats = await getDashboardStats(userId);
  const recentDocuments = await listDocumentsForUser(userId, {
    limit: 5,
    offset: 0,
  });
  return {
    stats,
    recentDocuments: recentDocuments.map((row) => serializeDocument(row, row)),
  };
}

export async function getPreviewInfo(userId: string, documentId: string) {
  const document = await getDocumentForUser(documentId, userId);
  if (!document?.active_version_id) {
    throw new AppError(404, "NOT_FOUND", "Document not ready for preview");
  }
  const version = await getVersionForUser(document.active_version_id, userId);
  if (!version || version.status !== "ready") {
    throw new AppError(409, "NOT_READY", "Document is still processing");
  }
  const token = createPreviewToken({
    userId,
    documentId,
    versionId: version.id,
  });
  return {
    documentId,
    versionId: version.id,
    filename: document.filename,
    mimeType: version.mime_type,
    pageCount: version.page_count,
    previewUrl: `/api/documents/${documentId}/preview?token=${encodeURIComponent(token)}`,
  };
}

export { markVersionReady, markVersionFailed, activateVersion, markDocumentFailedIfNoActive };

function serializeDocument(
  doc: {
    id: string;
    filename: string;
    mime_type: string;
    status: string;
    active_version_id: string | null;
    created_at: Date;
    updated_at: Date;
  },
  extra?: Record<string, unknown> | null,
) {
  return {
    id: doc.id,
    filename: doc.filename,
    mimeType: doc.mime_type,
    status: doc.status,
    activeVersionId: doc.active_version_id,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
    fileSize: extra?.file_size != null ? Number(extra.file_size) : null,
    version: extra?.version_number ?? null,
    versionStatus: extra?.version_status ?? null,
    errorMessage: (extra?.error_message as string | null | undefined) ?? null,
  };
}

function serializeVersion(version: {
  id: string;
  document_id: string;
  version_number: number;
  original_filename: string;
  mime_type: string;
  file_size: string | number;
  status: string;
  error_message: string | null;
  page_count: number | null;
  created_at: Date;
  processed_at: Date | null;
}) {
  return {
    id: version.id,
    documentId: version.document_id,
    versionNumber: version.version_number,
    filename: version.original_filename,
    mimeType: version.mime_type,
    fileSize: Number(version.file_size),
    status: version.status,
    errorMessage: version.error_message,
    pageCount: version.page_count,
    createdAt: version.created_at,
    processedAt: version.processed_at,
  };
}
