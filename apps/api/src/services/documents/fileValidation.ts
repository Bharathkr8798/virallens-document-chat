import path from "node:path";
import { fileTypeFromBuffer } from "file-type";
import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
} from "@virallens/shared";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";

const EXT_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
};

export async function validateUpload(file: {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}): Promise<{ mimeType: string; extension: string }> {
  if (file.size <= 0 || file.size > env.maxUploadBytes) {
    throw new AppError(
      400,
      "FILE_TOO_LARGE",
      `File must be between 1 byte and ${env.maxUploadBytes} bytes`,
    );
  }

  const extension = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
    throw new AppError(
      400,
      "UNSUPPORTED_TYPE",
      "Only PDF, DOCX, and TXT files are supported",
    );
  }

  const detected = await fileTypeFromBuffer(file.buffer);
  let mimeType = EXT_MIME[extension];

  if (extension === ".pdf") {
    if (detected && detected.mime !== "application/pdf") {
      throw new AppError(400, "INVALID_SIGNATURE", "File content is not a valid PDF");
    }
    if (!file.buffer.subarray(0, 5).toString("utf8").startsWith("%PDF")) {
      throw new AppError(400, "INVALID_SIGNATURE", "File content is not a valid PDF");
    }
    mimeType = "application/pdf";
  } else if (extension === ".docx") {
    // DOCX is a ZIP container
    if (detected && detected.mime !== "application/zip" && detected.mime !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      throw new AppError(400, "INVALID_SIGNATURE", "File content is not a valid DOCX");
    }
    mimeType =
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  } else if (extension === ".txt") {
    // Reject if binary magic detected
    if (detected) {
      throw new AppError(400, "INVALID_SIGNATURE", "File content is not plain text");
    }
    mimeType = "text/plain";
  }

  if (!ALLOWED_MIME_TYPES.includes(mimeType as (typeof ALLOWED_MIME_TYPES)[number])) {
    throw new AppError(400, "UNSUPPORTED_TYPE", "Unsupported MIME type");
  }

  return { mimeType, extension };
}
