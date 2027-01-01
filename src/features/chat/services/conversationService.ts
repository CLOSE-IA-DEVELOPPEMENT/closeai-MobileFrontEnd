import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isOnline } from '@/features/connection/services/connectionStore';
import {
  createLocalConversation as createLocalConversationRow,
  deleteLocalConversation,
  forgetReportsExcept,
  getLocalConversation,
  listLocalConversations,
  listLocalMessages,
  listLocalReports,
  listLocalSaved,
  localOnlyConversations,
  patchLocalConversation,
  reportsWaitingToHide,
  resolveConversationId,
  saveConversations,
  saveMessages,
} from '@/features/offline/repositories/chat';
import { isLocalConversationId } from '@/features/offline/repositories/ids';
import { updateQuestionScope } from '@/features/offline/repositories/outbox';
import { quietly } from '@/features/offline/services/network';
import { isAxiosError } from 'axios';
import {
  createChatError,
  isChatError,
  type ChatError,
  type Conversation,
  type Message,
  type MessageReport,
  type Page,
  type ReportedAnswer,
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

function mapReport(value: unknown): MessageReport | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Raw;
  return {
    status: raw.status === 'handled' ? 'handled' : 'pending',
    reason: asString(raw.reason) as MessageReport['reason'],
    comment: asString(raw.comment),
    reportedAt: asString(raw.reportedAt) ?? new Date(0).toISOString(),
    reply: asString(raw.reply),
    handledAt: asString(raw.handledAt),
    hidden: raw.hidden === true,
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
    // Absent : ancien serveur, on ne touche pas à ce que le téléphone connaît.
    ...('report' in raw ? { report: mapReport(raw.report) } : {}),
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

// Curseur des pages lues sur le téléphone : « local:<position> ».
const LOCAL_CURSOR = 'local:';
const isLocalCursor = (cursor?: string | null): cursor is string => Boolean(cursor?.startsWith(LOCAL_CURSOR));
const offsetOf = (cursor?: string | null) => (isLocalCursor(cursor) ? Number(cursor.slice(LOCAL_CURSOR.length)) || 0 : 0);
const localPage = <T,>(items: T[], total: number, limit: number, offset: number): Page<T> => ({
  items,
  nextCursor: offset + limit < total ? `${LOCAL_CURSOR}${offset + limit}` : null,
});

// Lecture sur le serveur sans repli local : utilisée par la synchronisation, qui gère elle-même l'enregistrement.
export async function fetchConversationsFromServer(params: ListParams = {}): Promise<Page<Conversation>> {
  try {
    const { data } = await httpClient.get('/conversations', {
      params: { limit: params.limit ?? 20, ...(params.cursor ? { cursor: params.cursor } : {}) },
    });
    return mapPage(data, mapConversation);
  } catch (error) {
    throw toChatError(error);
  }
}

export async function fetchMessagesFromServer(conversationId: string, params: ListParams = {}): Promise<Page<Message>> {
  try {
    const { data } = await httpClient.get(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
      params: { limit: params.limit ?? 20, ...(params.cursor ? { cursor: params.cursor } : {}) },
    });
    return mapPage(data, mapMessage);
  } catch (error) {
    throw toChatError(error);
  }
}

// GET /api/conversations : la plus récemment active en premier.
// Réseau d'abord ; sans réseau, les conversations gardées sur le téléphone.
export async function listConversations(params: ListParams = {}): Promise<Page<Conversation>> {
  if (!isApiConfigured) {
    if (!mock) throw createChatError('unknown');
    return { items: mock.sortedConversations(), nextCursor: null };
  }
  const limit = params.limit ?? 20;

  const fromPhone = async (offset: number) => {
    const { items, total } = await listLocalConversations(limit, offset);
    return localPage(items, total, limit, offset);
  };

  if (isLocalCursor(params.cursor)) return fromPhone(offsetOf(params.cursor));
  if (!isOnline()) {
    const page = await fromPhone(0);
    if (page.items.length > 0) return page;
  }

  try {
    const page = await fetchConversationsFromServer(params);
    await quietly(saveConversations(page.items));
    if (params.cursor) return page;
    // Première page : les conversations créées hors ligne (pas encore sur le serveur) restent en tête.
    const created = (await quietly(localOnlyConversations())) ?? [];
    return { items: [...created, ...page.items], nextCursor: page.nextCursor };
  } catch (error) {
    if (isChatError(error) && error.kind === 'network') {
      const page = await fromPhone(0);
      if (page.items.length > 0) return page;
    }
    throw error;
  }
}

// POST /api/conversations : spaceId facultatif (absent = tous les espaces). Demande le réseau.
export async function createConversation(spaceId?: string | null): Promise<Conversation> {
  if (!isApiConfigured) {
    if (!mock) throw createChatError('unknown');
    return mock.addConversation(spaceId ?? null);
  }
  try {
    const body = spaceId ? { spaceId } : {};
    const { data } = await httpClient.post<Raw>('/conversations', body);
    const conversation = mapConversation(data);
    await quietly(saveConversations([conversation]));
    return conversation;
  } catch (error) {
    throw toChatError(error);
  }
}

// Hors ligne : la conversation est créée sur le téléphone et envoyée au serveur avec la première question.
export function createLocalConversation(spaceId: string | null, spaceName: string | null): Promise<Conversation> {
  return createLocalConversationRow(spaceId, spaceName, 'Nouvelle conversation');
}

// GET /api/conversations/:id
export async function getConversation(id: string): Promise<Conversation> {
  if (!isApiConfigured) {
    const found = mock?.mockConversations.find((c) => c.id === id);
    if (!found) throw createChatError('not_found', 'CONVERSATION_NOT_FOUND');
    return found;
  }
  const resolved = await resolveConversationId(id);
  if (isLocalConversationId(resolved) || !isOnline()) {
    const local = await getLocalConversation(resolved);
    if (local) return local;
    if (isLocalConversationId(resolved)) throw createChatError('not_found', 'CONVERSATION_NOT_FOUND');
  }
  try {
    const { data } = await httpClient.get<Raw>(`/conversations/${encodeURIComponent(resolved)}`);
    const conversation = mapConversation(data);
    await quietly(saveConversations([conversation]));
    return conversation;
  } catch (error) {
    const failure = toChatError(error);
    if (failure.kind === 'network') {
      const local = await getLocalConversation(resolved);
      if (local) return local;
    }
    throw failure;
  }
}

// PATCH /api/conversations/:id : changer l'espace (spaceId, null = tous) ou renommer (title).
// Au moins un des deux champs est requis par le contrat.
// spaceName sert seulement aux conversations créées hors ligne (le serveur ne les connaît pas encore).
export async function updateConversation(
  id: string,
  patch: { spaceId?: string | null; title?: string; spaceName?: string | null },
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
  const resolved = await resolveConversationId(id);
  if (isLocalConversationId(resolved)) {
    const updated = await patchLocalConversation(resolved, {
      title: patch.title,
      spaceId: patch.spaceId,
      spaceName: patch.spaceId === undefined ? undefined : (patch.spaceName ?? null),
    });
    if (!updated) throw createChatError('not_found', 'CONVERSATION_NOT_FOUND');
    if (patch.spaceId !== undefined) await quietly(updateQuestionScope(resolved, patch.spaceId, patch.spaceName ?? null));
    return updated;
  }
  try {
    const body: { spaceId?: string | null; title?: string } = {};
    if (patch.spaceId !== undefined) body.spaceId = patch.spaceId;
    if (patch.title !== undefined) body.title = patch.title;
    const { data } = await httpClient.patch<Raw>(`/conversations/${encodeURIComponent(resolved)}`, body);
    const conversation = mapConversation(data);
    await quietly(saveConversations([conversation]));
    return conversation;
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
  const resolved = await resolveConversationId(id);
  if (isLocalConversationId(resolved)) {
    await deleteLocalConversation(resolved); // jamais partie sur le serveur : rien d'autre à faire
    return;
  }
  try {
    await httpClient.delete(`/conversations/${encodeURIComponent(resolved)}`);
    await quietly(deleteLocalConversation(resolved));
  } catch (error) {
    throw toChatError(error);
  }
}

// GET /api/conversations/:id/messages : du plus ancien au plus récent.
// Réseau d'abord ; sans réseau, les messages gardés sur le téléphone.
export async function listMessages(
  conversationId: string,
  params: ListParams = {},
): Promise<Page<Message>> {
  if (!isApiConfigured) {
    return { items: mock?.messagesOf(conversationId) ?? [], nextCursor: null };
  }
  const limit = params.limit ?? 20;
  const resolved = await resolveConversationId(conversationId);

  const fromPhone = async (offset: number) => {
    const { items, total } = await listLocalMessages(resolved, limit, offset);
    return localPage(items, total, limit, offset);
  };

  if (isLocalConversationId(resolved) || isLocalCursor(params.cursor)) return fromPhone(offsetOf(params.cursor));
  if (!isOnline()) {
    const page = await fromPhone(0);
    if (page.items.length > 0 || (await getLocalConversation(resolved))) return page;
  }

  try {
    const page = await fetchMessagesFromServer(resolved, params);
    await quietly(saveMessages(resolved, page.items));
    return page;
  } catch (error) {
    if (isChatError(error) && error.kind === 'network') {
      const page = await fromPhone(0);
      if (page.items.length > 0 || (await getLocalConversation(resolved))) return page;
    }
    throw error;
  }
}

// Mode simulé seulement : garde l'échange pour qu'il réapparaisse dans la liste et l'historique.
// Avec le vrai serveur, c'est lui qui enregistre : cette fonction ne fait rien.
export function rememberExchange(conversationId: string, exchange: Message[]): void {
  if (isApiConfigured) return;
  mock?.storeExchange(conversationId, exchange);
}

// Garde sur le téléphone un échange qui vient de se terminer (question + réponse), pour le relire hors ligne.
export async function cacheExchange(conversationId: string, exchange: Message[]): Promise<void> {
  const resolved = await resolveConversationId(conversationId);
  await quietly(saveMessages(resolved, exchange.filter((message) => !message.id.startsWith('local_'))));
  const last = [...exchange].reverse().find((message) => message.role === 'assistant');
  await quietly(
    patchLocalConversation(resolved, {
      preview: last ? last.content.slice(0, 140) : undefined,
      touch: true,
    }),
  );
}

// GET /api/messages/saved : réponses enregistrées, la plus récente en premier.
export async function listSavedMessages(params: ListParams = {}): Promise<Page<Message>> {
  if (!isApiConfigured) {
    return { items: mock?.savedMessages() ?? [], nextCursor: null };
  }
  const limit = params.limit ?? 20;
  const fromPhone = async (offset: number) => {
    const { items, total } = await listLocalSaved(limit, offset);
    return localPage(items, total, limit, offset);
  };

  if (isLocalCursor(params.cursor)) return fromPhone(offsetOf(params.cursor));
  if (!isOnline()) {
    const page = await fromPhone(0);
    if (page.items.length > 0) return page;
  }

  try {
    const { data } = await httpClient.get('/messages/saved', {
      params: { limit, ...(params.cursor ? { cursor: params.cursor } : {}) },
    });
    const page = mapPage(data, (item) => ({ ...mapMessage(item), saved: true }));
    const byConversation = new Map<string, Message[]>();
    for (const message of page.items) {
      byConversation.set(message.conversationId, [...(byConversation.get(message.conversationId) ?? []), message]);
    }
    for (const [conversationId, messages] of byConversation) await quietly(saveMessages(conversationId, messages));
    return page;
  } catch (error) {
    const failure = toChatError(error);
    if (failure.kind === 'network') {
      const page = await fromPhone(0);
      if (page.items.length > 0) return page;
    }
    throw failure;
  }
}

// GET /api/messages/reported : mes signalements, du plus récent au plus ancien (100 au plus).
// Réseau d'abord ; sans réseau, ceux gardés sur le téléphone.
export async function listMyReports(): Promise<ReportedAnswer[]> {
  if (!isApiConfigured) return [];
  if (!isOnline()) return listLocalReports();
  try {
    const { data } = await httpClient.get<{ items?: Raw[] }>('/messages/reported');
    const waiting = new Set((await quietly(reportsWaitingToHide())) ?? []);
    const items = (data.items ?? []).flatMap((raw) => {
      const report = mapReport(raw.report);
      return report && !waiting.has(String(raw.id))
        ? [{ ...mapMessage(raw), report, question: asString(raw.question), conversationTitle: asString(raw.conversationTitle) }]
        : [];
    });
    for (const item of items) await quietly(saveMessages(item.conversationId, [item]));
    await quietly(forgetReportsExcept(items.map((item) => item.id)));
    return items;
  } catch (error) {
    const failure = toChatError(error);
    if (failure.kind === 'network') return listLocalReports();
    throw failure;
  }
}
