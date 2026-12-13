import type { NextFunction, Request, Response } from "express";
import * as documentService from "../services/documents/documentService.js";
import {
  parsePreviewToken,
  readFile,
} from "../services/storage/index.js";
import { getVersionForUser } from "../repositories/documents.js";
import { AppError } from "../utils/errors.js";
import { listConversations } from "../repositories/conversations.js";

export async function upload(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError(400, "NO_FILE", "File is required");
    }
    const data = await documentService.uploadNewDocument({
      userId: req.user!.id,
      file: req.file,
    });
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function uploadVersion(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.file) {
      throw new AppError(400, "NO_FILE", "File is required");
    }
    const data = await documentService.uploadNewVersion({
      userId: req.user!.id,
      documentId: req.params.id,
      file: req.file,
    });
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentService.listDocuments(
      req.user!.id,
      req.query as Record<string, unknown>,
    );
    res.json({ data });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentService.getDocument(req.user!.id, req.params.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
}

export async function status(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentService.getDocumentStatus(
      req.user!.id,
      req.params.id,
    );
    res.json({ data });
  } catch (error) {
    next(error);
  }
}

export async function versions(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentService.getVersions(req.user!.id, req.params.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentService.deleteDocument(
      req.user!.id,
      req.params.id,
    );
    res.json({ data });
  } catch (error) {
    next(error);
  }
}

export async function previewMeta(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await documentService.getPreviewInfo(
      req.user!.id,
      req.params.id,
    );
    res.json({ data });
  } catch (error) {
    next(error);
  }
}

export async function previewFile(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const token = String(req.query.token ?? "");
    const claims = parsePreviewToken(token);
    if (claims.documentId !== req.params.id) {
      throw new AppError(403, "INVALID_PREVIEW_TOKEN", "Token mismatch");
    }
    // Prefer authenticated owner when cookie present; always enforce token user
    if (req.user && req.user.id !== claims.userId) {
      throw new AppError(403, "FORBIDDEN", "Not allowed");
    }
    const version = await getVersionForUser(claims.versionId, claims.userId);
    if (!version) throw new AppError(404, "NOT_FOUND", "File not found");
    const buffer = await readFile(version.storage_path);
    res.setHeader("Content-Type", version.mime_type);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${version.original_filename.replace(/"/g, "")}"`,
    );
    // Allow cross-origin iframe preview from the Vercel web app
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.removeHeader("X-Frame-Options");
    res.send(buffer);
  } catch (error) {
    next(error);
  }
}

export async function dashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentService.dashboard(req.user!.id);
    const recentConversations = await listConversations(req.user!.id, 5);
    res.json({
      data: {
        ...data,
        recentConversations: recentConversations.map((c) => ({
          id: c.id,
          title: c.title,
          updatedAt: c.updated_at,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}
