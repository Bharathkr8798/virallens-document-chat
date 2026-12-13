import type { Citation, DocumentStatus, MessageRole, VersionStatus } from "@virallens/shared";

export type { Citation, DocumentStatus, MessageRole, VersionStatus };

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt?: string | null;
}

export interface DocumentVersion {
  id: string;
  versionNumber: number;
  status: VersionStatus;
  originalFilename: string | null;
  sizeBytes: number | null;
  pageCount: number | null;
  errorMessage: string | null;
  createdAt: string | null;
  processedAt: string | null;
  isActive: boolean;
}

export interface DocumentItem {
  id: string;
  name: string;
  mimeType: string;
  status: DocumentStatus;
  activeVersionId: string | null;
  versionNumber: number | null;
  versionCount: number | null;
  sizeBytes: number | null;
  pageCount: number | null;
  errorMessage: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  versions: DocumentVersion[];
}

export interface DocumentStats {
  total: number;
  processed: number;
  processing: number;
  failed: number;
}

export interface Conversation {
  id: string;
  title: string;
  documentIds: string[];
  createdAt: string | null;
  updatedAt: string | null;
  messageCount: number | null;
  lastMessage: string | null;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  citations: Citation[];
  createdAt: string | null;
  /** The assistant could not ground an answer in the user's documents. */
  insufficientEvidence?: boolean;
  /** Streaming in progress (local only). */
  streaming?: boolean;
  /** Local error attached to a failed turn. */
  error?: string | null;
}

export interface ConversationDetail {
  conversation: Conversation;
  messages: ChatMessage[];
}

export interface PreviewInfo {
  url: string;
  expiresAt: string | null;
  mimeType: string | null;
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string | null;
  expiresAt: string | null;
  current: boolean;
}
