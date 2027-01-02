import { isOnline } from '@/features/connection/services/connectionStore';
import type { ChatMessage } from '@/features/chat/models/chatState';
import { runExchange } from '@/features/chat/services/exchangeRunner';
import {
  createConversation,
  fetchMessagesFromServer,
  getConversation,
  updateConversation,
} from '@/features/chat/services/conversationService';
import { sendHideReport, sendReport, sendSave, sendUnsave } from '@/features/chat/services/messageActionService';
import { DEFAULT_TITLE, titleFromQuestion } from '@/features/chat/utils/title';
import { isChatError } from '@/features/chat/models/chat.types';
import { getLocalConversation, promoteConversation, saveMessages, patchLocalConversation } from '../repositories/chat';
import { isLocalConversationId, newLocalId, nowIso } from '../repositories/ids';
import {
  bumpAction,
  claimQuestion,
  deleteAction,
  deleteQuestion,
  enqueueQuestion,
  getQuestion,
  listActions,
  listQuestions,
  releaseQuestion,
  retryFailedQuestions,
  type NewQuestion,
} from '../repositories/outbox';
import type { PendingQuestion } from '../models/offline.types';
import { notifyOutboxChanged, refreshOutboxCounts } from './outboxStore';

// ---------- Qui s'occupe de quelle conversation ----------
// Quand un écran de chat est ouvert sur une conversation, il envoie lui-même ses questions en attente
// (pour afficher la réponse en direct). L'envoi automatique laisse alors cette conversation tranquille.
const owners = new Map<string, number>();

export function registerChatOwner(conversationId: string): () => void {
  owners.set(conversationId, (owners.get(conversationId) ?? 0) + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const left = (owners.get(conversationId) ?? 1) - 1;
    if (left <= 0) owners.delete(conversationId);
    else owners.set(conversationId, left);
  };
}

const isOwned = (conversationId: string) => owners.has(conversationId);

// ---------- Mise en file ----------
export async function queueQuestion(input: NewQuestion): Promise<PendingQuestion> {
  const question = await enqueueQuestion(input);
  notifyOutboxChanged();
  return question;
}

export { claimQuestion, deleteQuestion };

// ---------- Conversation créée hors ligne : création sur le serveur ----------
const promotions = new Map<string, Promise<string>>();

// Crée la conversation sur le serveur et remplace l'identifiant provisoire partout. Renvoie le vrai identifiant.
export function promoteLocalConversation(localId: string): Promise<string> {
  const running = promotions.get(localId);
  if (running) return running;
  const job = (async () => {
    const local = await getLocalConversation(localId);
    const created = await createConversation(local?.spaceId ?? null);
    await promoteConversation(localId, created);
    return created.id;
  })().finally(() => promotions.delete(localId));
  promotions.set(localId, job);
  return job;
}

// ---------- Éviter les doublons ----------
// Si l'envoi précédent a été coupé en route, le serveur a peut-être déjà reçu la question.
// Avant de la renvoyer, on regarde si elle figure déjà dans la conversation.
export async function wasAlreadyDelivered(conversationId: string, question: PendingQuestion): Promise<boolean> {
  try {
    const page = await fetchMessagesFromServer(conversationId, { limit: 12 });
    const since = Date.parse(question.createdAt) - 120_000;
    const found = page.items.some(
      (message) =>
        message.role === 'user' &&
        message.content.trim() === question.question.trim() &&
        Date.parse(message.createdAt) >= since,
    );
    if (found) await saveMessages(conversationId, page.items);
    return found;
  } catch {
    return false;
  }
}

// ---------- Envoi d'une question ----------
type Delivery = 'sent' | 'failed' | 'offline';

async function deliver(question: PendingQuestion): Promise<Delivery> {
  let conversationId = question.conversationId;
  try {
    if (isLocalConversationId(conversationId)) conversationId = await promoteLocalConversation(conversationId);
  } catch (error) {
    if (isChatError(error) && error.kind === 'network') {
      await releaseQuestion(question.id, { error: 'network' });
      return 'offline';
    }
    await releaseQuestion(question.id, { failed: true, error: isChatError(error) ? error.kind : 'unknown' });
    return 'failed';
  }

  // question.attempts compte déjà cette tentative : plus de 1 = elle a déjà été tentée.
  if (question.attempts > 1 && (await wasAlreadyDelivered(conversationId, question))) {
    await deleteQuestion(question.id);
    return 'sent';
  }

  let assistant: ChatMessage = {
    id: newLocalId('local'),
    conversationId,
    role: 'assistant',
    content: '',
    status: 'sending',
    references: [],
    createdAt: nowIso(),
  };
  let ids: { messageId?: string; userMessageId?: string } | undefined;
  const outcome = await runExchange({
    conversationId,
    question: question.question,
    language: question.language ?? undefined,
    update: (change) => {
      assistant = change(assistant);
    },
    onDone: (done) => {
      ids = done;
    },
  });

  if (outcome === 'done') {
    await storeAnswer(conversationId, question, assistant, ids);
    await deleteQuestion(question.id);
    return 'sent';
  }

  const failure = assistant.failure ?? 'server';
  if (outcome === 'aborted' || failure === 'network' || failure === 'interrupted' || failure === 'timeout') {
    await releaseQuestion(question.id, { error: failure });
    return 'offline';
  }
  await releaseQuestion(question.id, { failed: true, error: failure });
  return 'failed';
}

async function storeAnswer(
  conversationId: string,
  question: PendingQuestion,
  assistant: ChatMessage,
  ids?: { messageId?: string; userMessageId?: string },
): Promise<void> {
  try {
    if (ids?.messageId && ids.userMessageId) {
      const now = nowIso();
      await saveMessages(conversationId, [
        {
          id: ids.userMessageId,
          conversationId,
          role: 'user',
          content: question.question,
          status: 'done',
          references: [],
          createdAt: question.createdAt,
        },
        { ...assistant, id: ids.messageId, createdAt: now },
      ]);
    } else {
      // Identifiants non fournis : on relit la fin de la conversation sur le serveur.
      const page = await fetchMessagesFromServer(conversationId, { limit: 12 });
      await saveMessages(conversationId, page.items);
    }
    await patchLocalConversation(conversationId, { preview: assistant.content.slice(0, 140), touch: true });
    const conversation = await getConversation(conversationId);
    if (conversation.title === DEFAULT_TITLE) {
      await updateConversation(conversationId, { title: titleFromQuestion(question.question) });
    }
  } catch {
    // La réponse est bien arrivée sur le serveur : la synchronisation la reprendra au prochain passage.
  }
}

// ---------- Petites actions (enregistrer, retirer, signaler) ----------
async function flushActions(): Promise<void> {
  for (const action of await listActions()) {
    if (!isOnline()) return;
    try {
      if (action.kind === 'save') await sendSave(action.targetId);
      else if (action.kind === 'unsave') await sendUnsave(action.targetId);
      else if (action.kind === 'hide_report') await sendHideReport(action.targetId);
      else await sendReport(action.targetId, action.payload ?? undefined);
      await deleteAction(action.id);
    } catch (error) {
      if (isChatError(error) && error.kind === 'network') return; // on reprendra plus tard
      // Réponse du serveur (message supprimé, droit retiré…) : réessayer ne servirait à rien.
      const attempts = await bumpAction(action.id, isChatError(error) ? error.kind : 'unknown');
      const permanent = isChatError(error) && (error.kind === 'not_found' || error.kind === 'forbidden');
      if (permanent || attempts >= 5) await deleteAction(action.id);
    }
  }
}

// ---------- Envoi de toute la file ----------
export type FlushResult = { sent: number; failed: number; offline: boolean };

let flushing: Promise<FlushResult> | null = null;

// Une seule exécution à la fois, même si le réseau « revient » plusieurs fois de suite.
export function flushOutbox(options: { includeFailed?: boolean } = {}): Promise<FlushResult> {
  if (flushing) return flushing;
  flushing = doFlush(options).finally(() => {
    flushing = null;
    notifyOutboxChanged();
  });
  return flushing;
}

export const isFlushing = () => flushing !== null;

async function doFlush(options: { includeFailed?: boolean }): Promise<FlushResult> {
  const result: FlushResult = { sent: 0, failed: 0, offline: false };
  if (!isOnline()) return { ...result, offline: true };
  if (options.includeFailed) await retryFailedQuestions();

  await flushActions();

  for (const queued of await listQuestions()) {
    if (!isOnline()) {
      result.offline = true;
      break;
    }
    if (queued.status !== 'waiting') continue;
    if (isOwned(queued.conversationId)) continue; // l'écran de chat ouvert s'en occupe
    if (!(await claimQuestion(queued.id))) continue;
    notifyOutboxChanged();
    const fresh = (await getQuestion(queued.id)) ?? queued;
    const delivery = await deliver(fresh);
    notifyOutboxChanged();
    if (delivery === 'sent') result.sent += 1;
    else if (delivery === 'failed') result.failed += 1;
    else {
      result.offline = true;
      break;
    }
  }
  await refreshOutboxCounts();
  return result;
}
