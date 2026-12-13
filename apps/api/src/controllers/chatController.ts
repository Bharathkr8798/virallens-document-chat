import type { NextFunction, Request, Response } from "express";
import * as chatService from "../services/chat/chatService.js";

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await chatService.createChat(req.user!.id, req.body);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await chatService.listChats(req.user!.id) });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({
      data: await chatService.getChat(req.user!.id, req.params.id),
    });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({
      data: await chatService.removeChat(req.user!.id, req.params.id),
    });
  } catch (error) {
    next(error);
  }
}

export async function clear(req: Request, res: Response, next: NextFunction) {
  try {
    res.json({
      data: await chatService.clearChat(req.user!.id, req.params.id),
    });
  } catch (error) {
    next(error);
  }
}

export async function sendMessage(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const wantsStream =
      req.headers.accept?.includes("text/event-stream") ||
      req.query.stream === "1";

    if (!wantsStream) {
      let answer = "";
      const result = await chatService.sendMessageStreaming({
        userId: req.user!.id,
        conversationId: req.params.id,
        raw: req.body,
        onToken: (token) => {
          answer += token;
        },
      });
      res.json({
        data: {
          answer: result.answer || answer,
          citations: result.citations,
          userMessageId: result.userMessageId,
          assistantMessageId: result.assistantMessageId,
        },
      });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (event: string, data: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const result = await chatService.sendMessageStreaming({
        userId: req.user!.id,
        conversationId: req.params.id,
        raw: req.body,
        onToken: (token) => send("token", { token }),
      });
      send("done", {
        answer: result.answer,
        citations: result.citations,
        userMessageId: result.userMessageId,
        assistantMessageId: result.assistantMessageId,
      });
      res.end();
    } catch (error) {
      send("error", {
        message: error instanceof Error ? error.message : "Chat failed",
      });
      res.end();
    }
  } catch (error) {
    next(error);
  }
}
