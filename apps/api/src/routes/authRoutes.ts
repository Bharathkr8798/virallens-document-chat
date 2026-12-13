import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  changePasswordSchema,
  loginSchema,
  signupSchema,
  updateProfileSchema,
} from "@virallens/shared";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRoutes: Router = Router();

authRoutes.post(
  "/signup",
  authLimiter,
  validateBody(signupSchema),
  authController.signup,
);
authRoutes.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  authController.login,
);
authRoutes.post("/logout", requireAuth, authController.logout);
authRoutes.get("/me", requireAuth, authController.me);
authRoutes.patch(
  "/profile",
  requireAuth,
  validateBody(updateProfileSchema),
  authController.updateProfile,
);
authRoutes.post(
  "/change-password",
  requireAuth,
  validateBody(changePasswordSchema),
  authController.changePassword,
);
authRoutes.get("/sessions", requireAuth, authController.sessions);
