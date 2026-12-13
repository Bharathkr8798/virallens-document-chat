import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as chatController from "../controllers/chatController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  createConversationSchema,
  sendMessageSchema,
} from "@virallens/shared";

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

export const chatRoutes: Router = Router();

chatRoutes.use(requireAuth);

chatRoutes.post(
  "/conversations",
  validateBody(createConversationSchema),
  chatController.create,
);
chatRoutes.get("/conversations", chatController.list);
chatRoutes.get("/conversations/:id", chatController.getOne);
chatRoutes.delete("/conversations/:id", chatController.remove);
chatRoutes.delete("/conversations/:id/messages", chatController.clear);
chatRoutes.post(
  "/conversations/:id/messages",
  chatLimiter,
  validateBody(sendMessageSchema),
  chatController.sendMessage,
);
