import { pool } from "../db/pool.js";
import type { Citation } from "@virallens/shared";

export interface ConversationRow {
  id: string;
  user_id: string;
  title: string;
  document_ids: string[];
  created_at: Date;
  updated_at: Date;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  user_id: string;
  role: string;
  content: string;
  citations: Citation[];
  created_at: Date;
}

export async function createConversation(input: {
  userId: string;
  title: string;
  documentIds: string[];
}): Promise<ConversationRow> {
  const result = await pool.query<ConversationRow>(
    `INSERT INTO conversations (user_id, title, document_ids)
     VALUES ($1,$2,$3)
     RETURNING *`,
    [input.userId, input.title, input.documentIds],
  );
  return result.rows[0];
}

export async function listConversations(userId: string, limit = 50) {
  const result = await pool.query<ConversationRow>(
    `SELECT * FROM conversations
     WHERE user_id = $1
     ORDER BY updated_at DESC
     LIMIT $2`,
    [userId, limit],
  );
  return result.rows;
}

export async function getConversation(
  id: string,
  userId: string,
): Promise<ConversationRow | null> {
  const result = await pool.query<ConversationRow>(
    `SELECT * FROM conversations WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  return result.rows[0] ?? null;
}

export async function deleteConversation(
  id: string,
  userId: string,
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM conversations WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function touchConversation(id: string): Promise<void> {
  await pool.query(
    `UPDATE conversations SET updated_at = NOW() WHERE id = $1`,
    [id],
  );
}

export async function updateConversationTitle(
  id: string,
  title: string,
): Promise<void> {
  await pool.query(`UPDATE conversations SET title = $2 WHERE id = $1`, [
    id,
    title,
  ]);
}

export async function insertMessage(input: {
  conversationId: string;
  userId: string;
  role: string;
  content: string;
  citations?: Citation[];
}): Promise<MessageRow> {
  const result = await pool.query<MessageRow>(
    `INSERT INTO messages (conversation_id, user_id, role, content, citations)
     VALUES ($1,$2,$3,$4,$5::jsonb)
     RETURNING *`,
    [
      input.conversationId,
      input.userId,
      input.role,
      input.content,
      JSON.stringify(input.citations ?? []),
    ],
  );
  return result.rows[0];
}

export async function listMessages(
  conversationId: string,
  userId: string,
): Promise<MessageRow[]> {
  const result = await pool.query<MessageRow>(
    `SELECT * FROM messages
     WHERE conversation_id = $1 AND user_id = $2
     ORDER BY created_at ASC`,
    [conversationId, userId],
  );
  return result.rows;
}

export async function clearMessages(
  conversationId: string,
  userId: string,
): Promise<void> {
  await pool.query(
    `DELETE FROM messages WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, userId],
  );
}
