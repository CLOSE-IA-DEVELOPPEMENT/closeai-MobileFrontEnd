import { useConnectionStatus } from '@/features/connection';
import { isApiConfigured } from '@/shared/api/httpClient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isChatError, type Conversation } from '../models/chat.types';
import type { ChatMessage } from '../models/chatState';
import {
  createConversation,
  getConversation,
  listMessages,
  rememberExchange,
  updateConversation,
} from '../services/conversationService';
import { runExchange } from '../services/exchangeRunner';
import { adoptServerIds } from '../utils/adoptServerIds';
import { settleAborted } from '../utils/applyStreamEvent';
import { scenarioForQuestion } from '../utils/mockScenario';
import { DEFAULT_TITLE, titleFromQuestion } from '../utils/title';

export type HistoryError = 'network' | 'not_found' | 'other';

const HISTORY_LIMIT = 50;
let counter = 0;
const localId = () => `local_${Date.now()}_${counter++}`;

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
  const [isStreaming, setIsStreaming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const conversationId = useRef<string | null>(routeId === 'new' ? null : routeId);
  const messagesRef = useRef<ChatMessage[]>([]);
  const abort = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);

  const commit = useCallback((next: ChatMessage[]) => {
    messagesRef.current = next;
    if (mounted.current) setMessages(next);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abort.current?.abort();
    };
  }, []);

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
      setConversation(info);
      setScope({ spaceId: info.spaceId, spaceName: info.spaceName });
      commit(page.items);
    } catch (caught) {
      if (!mounted.current) return;
      setHistoryError(
        isChatError(caught) ? (caught.kind === 'network' ? 'network' : caught.kind === 'not_found' ? 'not_found' : 'other') : 'other',
      );
    } finally {
      if (mounted.current) setIsLoadingHistory(false);
    }
  }, [commit]);

  useEffect(() => {
    if (conversationId.current) void loadHistory();
  }, [loadHistory]);

  // ---------- Envoi ----------
  const ensureConversation = useCallback(async (): Promise<string> => {
    if (conversationId.current) return conversationId.current;
    const created = await createConversation(scope.spaceId);
    conversationId.current = created.id;
    if (mounted.current) {
      setConversation(created);
      setScope({ spaceId: created.spaceId, spaceName: created.spaceName });
    }
    return created.id;
  }, [scope.spaceId]);

  const patchMessage = useCallback(
    (id: string, change: (message: ChatMessage) => ChatMessage) => {
      commit(messagesRef.current.map((message) => (message.id === id ? change(message) : message)));
    },
    [commit],
  );

  // Après une réponse complète : identifiants du serveur, titre, mémoire du mode simulé.
  const afterDone = useCallback(
    async (id: string, question: string) => {
      const current = messagesRef.current;
      if (isApiConfigured) {
        try {
          const page = await listMessages(id, { limit: HISTORY_LIMIT });
          commit(adoptServerIds(messagesRef.current, page.items));
        } catch {
          // Les identifiants locaux restent : Enregistrer et Signaler demanderont de réessayer.
        }
      } else {
        rememberExchange(id, current.slice(-2).map(({ failure: _f, queued: _q, ...message }) => message));
      }
      // Premier échange : titre d'après la question, si le serveur n'en a pas proposé un.
      setConversation((info) => {
        if (info && info.title === DEFAULT_TITLE) {
          const title = titleFromQuestion(question);
          void updateConversation(id, { title })
            .then((updated) => mounted.current && setConversation(updated))
            .catch(() => undefined);
        }
        return info;
      });
    },
    [commit],
  );

  // Envoie une question déjà présente dans la liste (userId) et fait écrire la réponse.
  const answer = useCallback(
    async (userId: string, question: string) => {
      if (busy.current) return;
      busy.current = true;
      setActionError(null);

      const assistantId = localId();
      const now = new Date().toISOString();
      let id: string;
      try {
        id = await ensureConversation();
      } catch {
        busy.current = false;
        // La question reste affichée ; l'utilisateur peut la renvoyer.
        patchMessage(userId, (message) => ({ ...message, status: 'error', failure: 'network' }));
        return;
      }

      patchMessage(userId, (message) => ({ ...message, conversationId: id, status: 'done', queued: false }));
      commit([
        ...messagesRef.current,
        {
          id: assistantId,
          conversationId: id,
          role: 'assistant',
          content: '',
          status: 'sending',
          references: [],
          createdAt: now,
        },
      ]);

      const controller = new AbortController();
      abort.current = controller;
      setIsStreaming(true);

      const outcome = await runExchange({
        conversationId: id,
        question,
        signal: controller.signal,
        scenario: __DEV__ && !isApiConfigured ? scenarioForQuestion(question) : undefined,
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

      if (outcome === 'done') await afterDone(id, question);
    },
    [ensureConversation, patchMessage, commit, afterDone],
  );

  const send = useCallback(
    (text: string) => {
      const question = text.trim();
      if (!question || busy.current) return;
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
      // Hors ligne : la question attend (en mémoire seulement) le retour du réseau.
      if (!isOffline) void answer(userMessage.id, question);
    },
    [answer, commit, isOffline],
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
        const updated = await updateConversation(id, { spaceId });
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
