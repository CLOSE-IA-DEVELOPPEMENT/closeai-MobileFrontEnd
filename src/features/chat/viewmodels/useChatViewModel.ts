import { useConnectionStatus } from '@/features/connection';
import { isLocalConversationId, isPendingQuestionId } from '@/features/offline/repositories/ids';
import { getQuestion, listQuestions, releaseQuestion } from '@/features/offline/repositories/outbox';
import { getLocalSpace } from '@/features/offline/repositories/spaces';
import type { PendingQuestion } from '@/features/offline/models/offline.types';
import {
  claimQuestion,
  deleteQuestion,
  promoteLocalConversation,
  queueQuestion,
  registerChatOwner,
  wasAlreadyDelivered,
} from '@/features/offline/services/outboxService';
import { notifyOutboxChanged } from '@/features/offline/services/outboxStore';
import { isApiConfigured } from '@/shared/api/httpClient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isChatError, type ChatErrorKind, type Conversation, type Message } from '../models/chat.types';
import type { ChatMessage, FailureKind } from '../models/chatState';
import {
  cacheExchange,
  createConversation,
  createLocalConversation,
  getConversation,
  listMessages,
  rememberExchange,
  updateConversation,
} from '../services/conversationService';
import { runExchange } from '../services/exchangeRunner';
import { getChatLanguage } from '../services/languageStore';
import { settleAborted } from '../utils/applyStreamEvent';
import { scenarioForQuestion } from '../utils/mockScenario';
import { DEFAULT_TITLE, titleFromQuestion } from '../utils/title';

export type HistoryError = 'network' | 'not_found' | 'other';

const HISTORY_LIMIT = 50;

// Pourquoi la création de la conversation a échoué, en langage de l'écran.
function failureOf(caught: unknown): FailureKind {
  const kind: ChatErrorKind | null = isChatError(caught) ? caught.kind : null;
  if (kind === 'network') return 'network';
  if (kind === 'forbidden') return 'forbidden';
  return 'server';
}

let counter = 0;
const localId = () => `local_${Date.now()}_${counter++}`;

// Une question de la file d'attente, telle qu'affichée dans la conversation.
function pendingToMessage(question: PendingQuestion): ChatMessage {
  const failed = question.status === 'failed';
  return {
    id: question.id,
    conversationId: question.conversationId,
    role: 'user',
    content: question.question,
    status: failed ? 'error' : 'sending',
    failure: failed ? 'server' : undefined,
    references: [],
    createdAt: question.createdAt,
    queued: !failed,
  };
}

// Remplace les identifiants provisoires d'un échange par ceux du serveur (utiles pour Enregistrer et Signaler).
// Ne remplace que si le serveur a bien la même question suivie d'une réponse.
function adoptIds(local: ChatMessage[], userKey: string, assistantKey: string, server: Message[]): ChatMessage[] {
  const user = local.find((message) => message.id === userKey);
  if (!user) return local;
  for (let index = server.length - 2; index >= 0; index--) {
    const askedBy = server[index];
    const answer = server[index + 1];
    if (askedBy.role === 'user' && answer.role === 'assistant' && askedBy.content.trim() === user.content.trim()) {
      return local.map((message) => {
        if (message.id === userKey) return { ...message, id: askedBy.id };
        if (message.id === assistantKey) return { ...message, id: answer.id };
        return message;
      });
    }
  }
  return local;
}

// Écran de chat. conversationId = 'new' : brouillon, la conversation est créée à la première question.
export function useChatViewModel(routeId: string, initialSpaceId: string | null) {
  const connection = useConnectionStatus();
  const isOffline = connection === 'offline';

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [scope, setScope] = useState<{ spaceId: string | null; spaceName: string | null }>({
    spaceId: initialSpaceId,
    spaceName: null,
  });
  const [isLoadingHistory, setIsLoadingHistory] = useState(routeId !== 'new');
  const [historyError, setHistoryError] = useState<HistoryError | null>(null);
  const [olderCursor, setOlderCursor] = useState<string | null>(null);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const conversationId = useRef<string | null>(routeId === 'new' ? null : routeId);
  const messagesRef = useRef<ChatMessage[]>([]);
  const abort = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const queueing = useRef(false);
  const mounted = useRef(true);
  const releaseOwner = useRef<(() => void) | null>(null);

  const commit = useCallback((next: ChatMessage[]) => {
    messagesRef.current = next;
    if (mounted.current) setMessages(next);
  }, []);

  // Tant que cet écran est ouvert sur une conversation, c'est lui qui envoie ses questions en attente
  // (l'envoi automatique en arrière-plan la laisse tranquille).
  const activate = useCallback((id: string | null) => {
    releaseOwner.current?.();
    releaseOwner.current = null;
    conversationId.current = id;
    if (id) releaseOwner.current = registerChatOwner(id);
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (conversationId.current) activate(conversationId.current);
    return () => {
      mounted.current = false;
      abort.current?.abort();
      releaseOwner.current?.();
      releaseOwner.current = null;
    };
  }, [activate]);

  // Nom de l'espace d'un brouillon ouvert depuis un espace (on ne reçoit que son identifiant).
  useEffect(() => {
    if (!initialSpaceId) return;
    void getLocalSpace(initialSpaceId).then((space) => {
      if (space && mounted.current) setScope((current) => (current.spaceName ? current : { ...current, spaceName: space.name }));
    });
  }, [initialSpaceId]);

  // ---------- Historique ----------
  const loadHistory = useCallback(async () => {
    const id = conversationId.current;
    if (!id) return;
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const [info, page] = await Promise.all([
        getConversation(id),
        listMessages(id, { limit: HISTORY_LIMIT }),
      ]);
      if (!mounted.current) return;
      // Les questions posées hors ligne et pas encore parties viennent à la suite de l'historique.
      const waiting = isApiConfigured ? await listQuestions(info.id).catch(() => [] as PendingQuestion[]) : [];
      if (!mounted.current) return;
      if (info.id !== id) activate(info.id); // la conversation créée hors ligne a reçu son vrai identifiant
      setConversation(info);
      setScope({ spaceId: info.spaceId, spaceName: info.spaceName });
      commit([...page.items, ...waiting.map(pendingToMessage)]);
      setOlderCursor(page.nextCursor);
    } catch (caught) {
      if (!mounted.current) return;
      setHistoryError(
        isChatError(caught) ? (caught.kind === 'network' ? 'network' : caught.kind === 'not_found' ? 'not_found' : 'other') : 'other',
      );
    } finally {
      if (mounted.current) setIsLoadingHistory(false);
    }
  }, [commit, activate]);

  useEffect(() => {
    if (conversationId.current) void loadHistory();
  }, [loadHistory]);

  // Messages plus anciens (le serveur renvoie l'historique par pages, du plus récent au plus ancien).
  const loadOlder = useCallback(async () => {
    const id = conversationId.current;
    if (!id || !olderCursor || isLoadingOlder) return;
    setIsLoadingOlder(true);
    try {
      const page = await listMessages(id, { limit: HISTORY_LIMIT, cursor: olderCursor });
      if (!mounted.current) return;
      const known = new Set(messagesRef.current.map((message) => message.id));
      commit([...page.items.filter((message) => !known.has(message.id)), ...messagesRef.current]);
      setOlderCursor(page.nextCursor);
    } catch {
      // Le bouton reste affiché : on peut réessayer.
    } finally {
      if (mounted.current) setIsLoadingOlder(false);
    }
  }, [olderCursor, isLoadingOlder, commit]);

  // ---------- Envoi ----------
  // Renvoie l'identifiant de la conversation sur le serveur : la crée si besoin, y compris
  // une conversation commencée hors ligne (identifiant provisoire).
  const ensureConversation = useCallback(async (): Promise<string> => {
    const current = conversationId.current;
    if (current && isLocalConversationId(current)) {
      const remoteId = await promoteLocalConversation(current);
      activate(remoteId);
      try {
        const info = await getConversation(remoteId);
        if (mounted.current) {
          setConversation(info);
          setScope({ spaceId: info.spaceId, spaceName: info.spaceName ?? scope.spaceName });
        }
      } catch {
        // L'identifiant suffit pour envoyer ; le titre se mettra à jour plus tard.
      }
      return remoteId;
    }
    if (current) return current;
    const created = await createConversation(scope.spaceId);
    activate(created.id);
    if (mounted.current) {
      setConversation(created);
      setScope({ spaceId: created.spaceId, spaceName: created.spaceName });
    }
    return created.id;
  }, [scope.spaceId, scope.spaceName, activate]);

  const patchMessage = useCallback(
    (id: string, change: (message: ChatMessage) => ChatMessage) => {
      commit(messagesRef.current.map((message) => (message.id === id ? change(message) : message)));
    },
    [commit],
  );

  // Premier échange : titre d'après la question, si la conversation n'en a pas encore.
  const applyTitle = useCallback((id: string, question: string) => {
    setConversation((info) => {
      if (info && info.title === DEFAULT_TITLE) {
        const title = titleFromQuestion(question);
        void updateConversation(id, { title })
          .then((updated) => mounted.current && setConversation(updated))
          .catch(() => undefined);
      }
      return info;
    });
  }, []);

  // Après une réponse complète : identifiants du serveur, copie locale, titre, mémoire du mode simulé.
  const afterDone = useCallback(
    async (
      id: string,
      question: string,
      keys: { user: string; assistant: string },
      ids?: { messageId?: string; userMessageId?: string },
    ) => {
      let userKey = keys.user;
      let assistantKey = keys.assistant;
      if (isApiConfigured && ids?.messageId && ids.userMessageId) {
        // Le serveur a donné les identifiants dans l'événement « done » : pas besoin de relire l'historique.
        const { messageId, userMessageId } = ids;
        commit(
          messagesRef.current.map((message) =>
            message.id === keys.user
              ? { ...message, id: userMessageId }
              : message.id === keys.assistant
                ? { ...message, id: messageId }
                : message,
          ),
        );
        userKey = userMessageId;
        assistantKey = messageId;
      } else if (isApiConfigured) {
        try {
          const page = await listMessages(id, { limit: HISTORY_LIMIT });
          commit(adoptIds(messagesRef.current, keys.user, keys.assistant, page.items));
        } catch {
          // Les identifiants locaux restent : Enregistrer et Signaler demanderont de réessayer.
        }
      }

      const exchange = messagesRef.current
        .filter((message) => message.id === userKey || message.id === assistantKey)
        .map(({ failure: _f, queued: _q, ...message }) => message);
      if (isApiConfigured) void cacheExchange(id, exchange);
      else rememberExchange(id, exchange);
      applyTitle(id, question);
    },
    [commit, applyTitle],
  );

  // Après « Arrêter » : le serveur garde la question et le texte déjà reçu.
  const afterStopped = useCallback(
    (id: string, question: string, keys: { user: string; assistant: string }) => {
      if (isApiConfigured) {
        // L'enregistrement se termine juste après l'arrêt : on relit un instant plus tard.
        setTimeout(async () => {
          if (!mounted.current) return;
          try {
            const page = await listMessages(id, { limit: HISTORY_LIMIT });
            if (mounted.current) commit(adoptIds(messagesRef.current, keys.user, keys.assistant, page.items));
          } catch {
            // Les identifiants locaux restent.
          }
        }, 1200);
      } else {
        const list = messagesRef.current;
        const lastUser = [...list].map((message) => message.role).lastIndexOf('user');
        if (lastUser >= 0) {
          rememberExchange(
            id,
            list.slice(lastUser).map(({ failure: _f, queued: _q, ...message }) => message),
          );
        }
      }
      applyTitle(id, question);
    },
    [commit, applyTitle],
  );

  // Envoie une question déjà présente dans la liste (userId) et fait écrire la réponse.
  const answer = useCallback(
    async (userId: string, question: string) => {
      if (busy.current) return;
      busy.current = true;
      setActionError(null);

      // Une question venue de la file d'attente : on la « réserve » pour qu'elle ne parte qu'une fois.
      const fromQueue = isPendingQuestionId(userId);
      if (fromQueue && !(await claimQuestion(userId))) {
        busy.current = false; // l'envoi automatique s'en occupe : l'historique la montrera
        return;
      }
      const settleQueue = async (outcome: 'sent' | 'retry' | 'failed', error?: string) => {
        if (!fromQueue) return;
        if (outcome === 'sent') await deleteQuestion(userId);
        else await releaseQuestion(userId, { failed: outcome === 'failed', error });
        notifyOutboxChanged();
      };

      const assistantId = localId();
      const now = new Date().toISOString();
      let id: string;
      try {
        id = await ensureConversation();
      } catch (caught) {
        busy.current = false;
        if (__DEV__) console.warn('[chat] création de la conversation impossible', caught);
        const failure = failureOf(caught);
        await settleQueue(failure === 'network' ? 'retry' : 'failed', failure);
        // La question reste affichée ; l'utilisateur peut la renvoyer.
        patchMessage(userId, (message) => ({ ...message, status: 'error', failure, queued: false }));
        return;
      }

      // Une coupure en cours d'envoi a pu laisser la question arriver : on vérifie avant de la renvoyer.
      if (fromQueue) {
        const entry = await getQuestion(userId);
        if (entry && entry.attempts > 1 && (await wasAlreadyDelivered(id, entry))) {
          await settleQueue('sent');
          busy.current = false;
          void loadHistory();
          return;
        }
      }

      patchMessage(userId, (message) => ({ ...message, conversationId: id, status: 'done', queued: false }));
      const placeholder: ChatMessage = {
        id: assistantId,
        conversationId: id,
        role: 'assistant',
        content: '',
        status: 'sending',
        references: [],
        createdAt: now,
      };
      // La réponse se place juste après sa question (d'autres questions en attente peuvent suivre).
      const list = [...messagesRef.current];
      const position = list.findIndex((message) => message.id === userId);
      list.splice(position >= 0 ? position + 1 : list.length, 0, placeholder);
      commit(list);

      const controller = new AbortController();
      abort.current = controller;
      setIsStreaming(true);

      let doneIds: { messageId?: string; userMessageId?: string } | undefined;
      const outcome = await runExchange({
        conversationId: id,
        question,
        signal: controller.signal,
        scenario: __DEV__ && !isApiConfigured ? scenarioForQuestion(question) : undefined,
        language: getChatLanguage() === 'auto' ? undefined : getChatLanguage(),
        clientMessageId: isPendingQuestionId(userId) ? userId : undefined,
        onDone: (ids) => {
          doneIds = ids;
        },
        update: (change) => patchMessage(assistantId, change),
      });

      abort.current = null;
      if (outcome === 'aborted') {
        const current = messagesRef.current.find((message) => message.id === assistantId);
        const settled = current ? settleAborted(current) : null;
        commit(
          settled
            ? messagesRef.current.map((message) => (message.id === assistantId ? settled : message))
            : messagesRef.current.filter((message) => message.id !== assistantId),
        );
      }

      if (mounted.current) setIsStreaming(false);
      busy.current = false;

      const keys = { user: userId, assistant: assistantId };
      if (outcome === 'done') {
        await settleQueue('sent');
        await afterDone(id, question, keys, doneIds);
      } else if (outcome === 'aborted') {
        await settleQueue('sent'); // le serveur garde la question et le texte déjà reçu
        afterStopped(id, question, keys);
      } else {
        const failure = messagesRef.current.find((message) => message.id === assistantId)?.failure ?? 'server';
        const transient = failure === 'network' || failure === 'interrupted' || failure === 'timeout';
        await settleQueue(transient ? 'retry' : 'failed', failure);
      }
    },
    [ensureConversation, patchMessage, commit, afterDone, afterStopped, loadHistory],
  );

  // Hors ligne : la question est enregistrée sur le téléphone (SQLite) et partira au retour du réseau.
  const enqueueOffline = useCallback(
    async (question: string) => {
      if (queueing.current) return;
      queueing.current = true;
      try {
        let id = conversationId.current;
        if (!id) {
          const created = await createLocalConversation(scope.spaceId, scope.spaceName);
          activate(created.id);
          id = created.id;
          if (mounted.current) setConversation(created);
        }
        const queued = await queueQuestion({
          conversationId: id,
          spaceId: scope.spaceId,
          spaceName: scope.spaceName,
          question,
          language: getChatLanguage() === 'auto' ? null : getChatLanguage(),
        });
        if (!messagesRef.current.some((message) => message.id === queued.id)) {
          commit([...messagesRef.current, pendingToMessage(queued)]);
        }
        if (!conversation || conversation.title === DEFAULT_TITLE) {
          void updateConversation(id, { title: titleFromQuestion(question) })
            .then((updated) => mounted.current && setConversation(updated))
            .catch(() => undefined);
        }
      } catch {
        setActionError('queue');
      } finally {
        queueing.current = false;
      }
    },
    [scope.spaceId, scope.spaceName, conversation, activate, commit],
  );

  const send = useCallback(
    (text: string) => {
      const question = text.trim();
      if (!question || busy.current) return;
      if (isOffline && isApiConfigured) {
        void enqueueOffline(question);
        return;
      }
      const userMessage: ChatMessage = {
        id: localId(),
        conversationId: conversationId.current ?? '',
        role: 'user',
        content: question,
        status: isOffline ? 'sending' : 'done',
        references: [],
        createdAt: new Date().toISOString(),
        queued: isOffline,
      };
      commit([...messagesRef.current, userMessage]);
      // Mode simulé hors ligne : la question attend en mémoire. Avec le vrai serveur, voir enqueueOffline.
      if (!isOffline) void answer(userMessage.id, question);
    },
    [answer, commit, isOffline, enqueueOffline],
  );

  // Retour du réseau : on envoie la première question en attente.
  useEffect(() => {
    if (isOffline || busy.current) return;
    const waiting = messagesRef.current.find((message) => message.queued);
    if (waiting) void answer(waiting.id, waiting.content);
  }, [isOffline, messages, answer]);

  const stop = useCallback(() => abort.current?.abort(), []);

  // Relance la dernière question (réponse en erreur ou question non partie).
  const retry = useCallback(() => {
    if (busy.current) return;
    const list = messagesRef.current;
    const lastUserIndex = [...list].map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex < 0) return;
    const question = list[lastUserIndex];
    commit(list.filter((message, index) => !(index > lastUserIndex && message.role === 'assistant')));
    void answer(question.id, question.content);
  }, [answer, commit]);

  // ---------- Conversation ----------
  const rename = useCallback(
    async (title: string): Promise<boolean> => {
      const id = conversationId.current;
      const clean = title.trim();
      if (!id || !clean) return false;
      try {
        const updated = await updateConversation(id, { title: clean });
        if (mounted.current) setConversation(updated);
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  const changeSpace = useCallback(
    async (spaceId: string | null, spaceName: string | null): Promise<boolean> => {
      const id = conversationId.current;
      if (!id) {
        // Brouillon : l'espace sera utilisé à la création.
        setScope({ spaceId, spaceName });
        return true;
      }
      try {
        const updated = await updateConversation(id, { spaceId, spaceName });
        if (mounted.current) {
          setConversation(updated);
          setScope({ spaceId: updated.spaceId, spaceName: updated.spaceName ?? spaceName });
        }
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  return {
    conversationId: conversationId.current,
    title: conversation?.title ?? null,
    scope,
    messages,
    isLoadingHistory,
    historyError,
    reloadHistory: loadHistory,
    hasOlder: olderCursor !== null,
    isLoadingOlder,
    loadOlder,
    isStreaming,
    isOffline,
    actionError,
    send,
    stop,
    retry,
    rename,
    changeSpace,
    setMessages: commit,
    getMessages: () => messagesRef.current,
  };
}
