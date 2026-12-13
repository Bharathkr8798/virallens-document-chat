import {
  createConversationSchema,
  sendMessageSchema,
  type Citation,
} from "@virallens/shared";
import {
  clearMessages,
  createConversation,
  deleteConversation,
  getConversation,
  insertMessage,
  listConversations,
  listMessages,
  touchConversation,
  updateConversationTitle,
} from "../../repositories/conversations.js";
import { AppError } from "../../utils/errors.js";
import {
  buildCitations,
  generateAnswerStream,
  retrieveContext,
} from "../rag/ragService.js";

export async function createChat(
  userId: string,
  raw: unknown,
) {
  const input = createConversationSchema.parse(raw ?? {});
  const title = input.title?.trim() || "New conversation";
  const conversation = await createConversation({
    userId,
    title,
    documentIds: input.documentIds ?? [],
  });
  return serializeConversation(conversation);
}

export async function listChats(userId: string) {
  const rows = await listConversations(userId);
  return rows.map(serializeConversation);
}

export async function getChat(userId: string, conversationId: string) {
  const conversation = await getConversation(conversationId, userId);
  if (!conversation) throw new AppError(404, "NOT_FOUND", "Conversation not found");
  const messages = await listMessages(conversationId, userId);
  return {
    ...serializeConversation(conversation),
    messages: messages.map(serializeMessage),
  };
}

export async function removeChat(userId: string, conversationId: string) {
  const ok = await deleteConversation(conversationId, userId);
  if (!ok) throw new AppError(404, "NOT_FOUND", "Conversation not found");
  return { deleted: true };
}

export async function clearChat(userId: string, conversationId: string) {
  const conversation = await getConversation(conversationId, userId);
  if (!conversation) throw new AppError(404, "NOT_FOUND", "Conversation not found");
  await clearMessages(conversationId, userId);
  return { cleared: true };
}

export async function sendMessageStreaming(input: {
  userId: string;
  conversationId: string;
  raw: unknown;
  onToken: (token: string) => void;
}): Promise<{ answer: string; citations: Citation[]; userMessageId: string; assistantMessageId: string }> {
  const body = sendMessageSchema.parse(input.raw);
  const conversation = await getConversation(input.conversationId, input.userId);
  if (!conversation) {
    throw new AppError(404, "NOT_FOUND", "Conversation not found");
  }

  const documentIds =
    body.documentIds ??
    (conversation.document_ids?.length ? conversation.document_ids : undefined);

  const userMessage = await insertMessage({
    conversationId: conversation.id,
    userId: input.userId,
    role: "user",
    content: body.content,
  });

  if (conversation.title === "New conversation") {
    await updateConversationTitle(
      conversation.id,
      body.content.slice(0, 80),
    );
  }

  const chunks = await retrieveContext({
    userId: input.userId,
    question: body.content,
    documentIds,
  });
  const citations = buildCitations(chunks);

  let answer = "";
  for await (const token of generateAnswerStream({
    question: body.content,
    chunks,
  })) {
    answer += token;
    input.onToken(token);
  }

  const assistantMessage = await insertMessage({
    conversationId: conversation.id,
    userId: input.userId,
    role: "assistant",
    content: answer,
    citations,
  });
  await touchConversation(conversation.id);

  return {
    answer,
    citations,
    userMessageId: userMessage.id,
    assistantMessageId: assistantMessage.id,
  };
}

function serializeConversation(row: {
  id: string;
  title: string;
  document_ids: string[];
  created_at: Date;
  updated_at: Date;
}) {
  return {
    id: row.id,
    title: row.title,
    documentIds: row.document_ids ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function serializeMessage(row: {
  id: string;
  role: string;
  content: string;
  citations: Citation[];
  created_at: Date;
}) {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    citations: row.citations ?? [],
    createdAt: row.created_at,
  };
}
