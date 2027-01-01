import type { ReportReason } from '@/features/offline/models/offline.types';
import type { Reference } from '@/features/references';

// Conversation telle que renvoyée par GET /api/conversations (contrat d'API, section « Conversation »).
export type Conversation = {
  id: string;
  title: string;
  // null = la conversation porte sur tous les espaces de l'utilisateur.
  spaceId: string | null;
  spaceName: string | null;
  createdAt: string;
  updatedAt: string;
  lastMessagePreview: string | null;
};

// États d'une réponse
export type MessageStatus =
  | 'sending'
  | 'streaming'
  | 'done'
  | 'insufficient'
  | 'error';

// Signalement d'une réponse et, une fois traité, message de l'administration.
export type MessageReport = {
  status: 'pending' | 'handled';
  reason: ReportReason | null;
  comment: string | null;
  reportedAt: string;
  reply: string | null;
  handledAt: string | null;
  // Retiré de « Mes signalements » ; la correction reste visible dans la conversation.
  hidden?: boolean;
};

// Élément de « Mes signalements ».
export type ReportedAnswer = Message & {
  report: MessageReport;
  question: string | null;
  conversationTitle: string | null;
};

export type Message = {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  status: MessageStatus;
  references: Reference[];
  // Réponse enregistrée par l'utilisateur (absent = inconnu).
  saved?: boolean;
  // null = jamais signalée (absent = inconnu).
  report?: MessageReport | null;
  createdAt: string;
};

export type Page<T> = { items: T[]; nextCursor: string | null };

export type ChatErrorKind =
  | 'network'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'unavailable'
  | 'unknown';

export type ChatError = Error & { kind: ChatErrorKind; code?: string };

export function createChatError(kind: ChatErrorKind, code?: string): ChatError {
  return Object.assign(new Error(kind), { kind, code });
}

export function isChatError(value: unknown): value is ChatError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}
