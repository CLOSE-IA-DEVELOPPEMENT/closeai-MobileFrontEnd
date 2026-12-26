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

export type Message = {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  status: MessageStatus;
  references: Reference[];
  // Réponse enregistrée par l'utilisateur (absent = inconnu).
  saved?: boolean;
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
