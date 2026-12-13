import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env, isAllowedWebOrigin } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRoutes } from "./routes/authRoutes.js";
import { documentRoutes } from "./routes/documentRoutes.js";
import { chatRoutes } from "./routes/chatRoutes.js";

export function createApp(): Express {
  const app = express();

  app.set("trust proxy", 1);
  // Allow Vercel (and WEB_ORIGIN) to iframe PDF previews from this API host.
  // Default helmet frameguard (SAMEORIGIN) caused "refused to connect" in the web UI.
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      frameguard: false,
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          frameAncestors: [
            "'self'",
            ...env.webOrigins,
            "https://*.vercel.app",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
          ],
        },
      },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        // Non-browser clients (curl, health checks) send no Origin
        if (isAllowedWebOrigin(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "virallens-api" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/documents", documentRoutes);
  app.use("/api/chat", chatRoutes);

  app.use(errorHandler);
  return app;
}
