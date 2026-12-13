import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import * as documentsController from "../controllers/documentsController.js";
import { requireAuth } from "../middleware/auth.js";
import { env } from "../config/env.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadBytes },
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

export const documentRoutes: Router = Router();

documentRoutes.get("/dashboard", requireAuth, documentsController.dashboard);
documentRoutes.get("/", requireAuth, documentsController.list);
documentRoutes.post(
  "/upload",
  requireAuth,
  uploadLimiter,
  upload.single("file"),
  documentsController.upload,
);
documentRoutes.get("/:id", requireAuth, documentsController.getOne);
documentRoutes.get("/:id/status", requireAuth, documentsController.status);
documentRoutes.get("/:id/versions", requireAuth, documentsController.versions);
documentRoutes.post(
  "/:id/versions",
  requireAuth,
  uploadLimiter,
  upload.single("file"),
  documentsController.uploadVersion,
);
documentRoutes.delete("/:id", requireAuth, documentsController.remove);
documentRoutes.get(
  "/:id/preview-meta",
  requireAuth,
  documentsController.previewMeta,
);
documentRoutes.get("/:id/preview", documentsController.previewFile);
