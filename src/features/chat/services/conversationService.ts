import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isAxiosError } from 'axios';
import {
  createChatError,
  type ChatError,
  type Conversation,
  type Message,
  type Page,
} from '../models/chat.types';

// Données simulées : chargées seulement en développement, jamais dans l'application publiée.
const mock: typeof import('../mocks/conversationMock') | null = __DEV__
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? require('../mocks/conversationMock')
  : null;

type Raw = Record<string, unknown>;

// ---------- Conversion des réponses du serveur ----------
// Seul endroit à adapter si le contrat évolue.
function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function mapConversation(raw: Raw): Conversation {
  const last = raw.lastMessage as { preview?: unknown } | null | undefined;
  return {
    id: String(raw.id),
    title: asString(raw.title) ?? 'Nouvelle conversation',
    spaceId: asString(raw.spaceId),
    spaceName: asString(raw.spaceName),
    createdAt: asString(raw.createdAt) ?? new Date(0).toISOString(),
    updatedAt: asString(raw.updatedAt) ?? new Date(0).toISOString(),
    lastMessagePreview: typeof last?.preview === 'string' ? last.preview : null,
  };
}

function mapMessage(raw: Raw): Message {
  const status = ['done', 'insufficient', 'error'].includes(String(raw.status))
    ? (raw.status as Message['status'])
    : 'done';
  return {
    id: String(raw.id),
    conversationId: String(raw.conversationId),
    role: raw.role === 'user' ? 'user' : 'assistant',
    content: asString(raw.content) ?? '',
    status,
    // Les références sont typées par features/references : on ne garde que celles qui ont un id.
    references: Array.isArray(raw.references)
      ? (raw.references as Message['references']).filter(
          (item) => typeof item === 'object' && item !== null && 'id' in item,
        )
      : [],
    createdAt: asString(raw.createdAt) ?? new Date(0).toISOString(),
    ...(typeof raw.saved === 'boolean' ? { saved: raw.saved } : {}),
  };
}

function mapPage<T>(raw: unknown, mapItem: (item: Raw) => T): Page<T> {
  const body = (raw ?? {}) as { items?: unknown; nextCursor?: unknown };
  const items = Array.isArray(body.items) ? (body.items as Raw[]).map(mapItem) : [];
  return {
    items,
    nextCursor: typeof body.nextCursor === 'string' ? body.nextCursor : null,
  };
}

// ---------- Erreurs ----------
// Le backend renvoie { statusCode, code, message } ; le mobile s'appuie sur « code ».
function toChatError(error: unknown): ChatError {
  if (isAxiosError(error)) {
    if (!error.response) return createChatError('network');
    const status = error.response.status;
    const code = typeof error.response.data?.code === 'string' ? error.response.data.code : undefined;
    if (status === 401) return createChatError('unauthenticated', code);
    if (status === 403) return createChatError('forbidden', code);
    if (status === 404) return createChatError('not_found', code);
    if (status === 503) return createChatError('unavailable', code);
    return createChatError('unknown', code);
  }
  return createChatError('unknown');
}

// ---------- Routes du contrat (préfixe /api inclus dans EXPO_PUBLIC_API_URL) ----------

export type ListParams = { limit?: number; cursor?: string | null };

// GET /api/conversations : la plus récemment active en premier.
export async function listConversations(params: ListParams = {}): Promise<Page<Conversation>> {
  if (!isApiConfigured) {
    if (!mock) throw createChatError('unknown');
    return { items: mock.sortedConversations(), nextCursor: null };
  }
  try {
    const { data } = await httpClient.get('/conversations', {
      params: { limit: params.limit ?? 20, ...(params.cursor ? { cursor: params.cursor } : {}) },
    });
    return mapPage(data, mapConversation);
  } catch (error) {
    throw toChatError(error);
  }
}

// POST /api/conversations : spaceId facultatif (absent = tous les espaces).
export async function createConversation(spaceId?: string | null): Promise<Conversation> {
  if (!isApiConfigured) {
    if (!mock) throw createChatError('unknown');
    return mock.addConversation(spaceId ?? null);
  }
  try {
    const body = spaceId ? { spaceId } : {};
    const { data } = await httpClient.post<Raw>('/conversations', body);
    return mapConversation(data);
  } catch (error) {
    throw toChatError(error);
  }
}

// GET /api/conversations/:id
export async function getConversation(id: string): Promise<Conversation> {
  if (!isApiConfigured) {
    const found = mock?.mockConversations.find((c) => c.id === id);
    if (!found) throw createChatError('not_found', 'CONVERSATION_NOT_FOUND');
    return found;
  }
  try {
    const { data } = await httpClient.get<Raw>(`/conversations/${encodeURIComponent(id)}`);
    return mapConversation(data);
  } catch (error) {
    throw toChatError(error);
  }
}

// PATCH /api/conversations/:id : changer l'espace (spaceId, null = tous) ou renommer (title).
// Au moins un des deux champs est requis par le contrat.
export async function updateConversation(
  id: string,
  patch: { spaceId?: string | null; title?: string },
): Promise<Conversation> {
  if (patch.spaceId === undefined && patch.title === undefined) {
    throw createChatError('unknown', 'NOTHING_TO_UPDATE');
  }
  if (!isApiConfigured) {
    if (!mock) throw createChatError('unknown');
    const updated = mock.patchConversation(id, patch);
    if (!updated) throw createChatError('not_found', 'CONVERSATION_NOT_FOUND');
    return updated;
  }
  try {
    const { data } = await httpClient.patch<Raw>(`/conversations/${encodeURIComponent(id)}`, patch);
    return mapConversation(data);
  } catch (error) {
    throw toChatError(error);
  }
}

// DELETE /api/conversations/:id : réponse 204.
export async function deleteConversation(id: string): Promise<void> {
  if (!isApiConfigured) {
    mock?.removeConversation(id);
    return;
  }
  try {
    await httpClient.delete(`/conversations/${encodeURIComponent(id)}`);
  } catch (error) {
    throw toChatError(error);
  }
}

// GET /api/conversations/:id/messages : du plus ancien au plus récent.
export async function listMessages(
  conversationId: string,
  params: ListParams = {},
): Promise<Page<Message>> {
  if (!isApiConfigured) {
    return { items: mock?.messagesOf(conversationId) ?? [], nextCursor: null };
  }
  try {
    const { data } = await httpClient.get(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
      params: { limit: params.limit ?? 20, ...(params.cursor ? { cursor: params.cursor } : {}) },
    });
    return mapPage(data, mapMessage);
  } catch (error) {
    throw toChatError(error);
  }
}

// Mode simulé seulement : garde l'échange pour qu'il réapparaisse dans la liste et l'historique.
// Avec le vrai serveur, c'est lui qui enregistre : cette fonction ne fait rien.
export function rememberExchange(conversationId: string, exchange: Message[]): void {
  if (isApiConfigured) return;
  mock?.storeExchange(conversationId, exchange);
}

// GET /api/messages/saved : réponses enregistrées, la plus récente en premier.
export async function listSavedMessages(params: ListParams = {}): Promise<Page<Message>> {
  if (!isApiConfigured) {
    return { items: mock?.savedMessages() ?? [], nextCursor: null };
  }
  try {
    const { data } = await httpClient.get('/messages/saved', {
      params: { limit: params.limit ?? 20, ...(params.cursor ? { cursor: params.cursor } : {}) },
    });
    return mapPage(data, (item) => ({ ...mapMessage(item), saved: true }));
  } catch (error) {
    throw toChatError(error);
  }
}
