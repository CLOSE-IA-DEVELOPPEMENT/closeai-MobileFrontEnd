import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { isChatError, type ChatError, type Conversation } from '../models/chat.types';
import {
  deleteConversation,
  listConversations,
  updateConversation,
} from '../services/conversationService';
import { groupConversations } from '../utils/groupByDate';

type LoadMode = 'initial' | 'pull' | 'silent';
type ErrorKind = ChatError['kind'];

export function useConversationsViewModel() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<ErrorKind | null>(null);
  const [actionError, setActionError] = useState<ErrorKind | null>(null);

  const inFlight = useRef(false);
  const isFocused = useRef(false);
  const loadedOnce = useRef(false);
  const cursorRef = useRef<string | null>(null);

  const load = useCallback(async (mode: LoadMode) => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (mode === 'pull') setIsRefreshing(true);
    try {
      const page = await listConversations();
      if (!isFocused.current) return;
      setItems(page.items);
      cursorRef.current = page.nextCursor;
      setNextCursor(page.nextCursor);
      setError(null);
    } catch (caught) {
      if (!isFocused.current) return;
      // Rechargement silencieux : une erreur passagère ne remplace pas la liste affichée.
      if (mode !== 'silent') setError(isChatError(caught) ? caught.kind : 'unknown');
    } finally {
      inFlight.current = false;
      if (isFocused.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  // La liste est rechargée à chaque retour sur l'écran (nouvelle conversation, renommage…).
  useFocusEffect(
    useCallback(() => {
      isFocused.current = true;
      void load(loadedOnce.current ? 'silent' : 'initial');
      loadedOnce.current = true;
      return () => {
        isFocused.current = false;
      };
    }, [load]),
  );

  const refresh = useCallback(() => load('pull'), [load]);

  const retry = useCallback(() => {
    setError(null);
    setIsLoading(true);
    void load('initial');
  }, [load]);

  const loadMore = useCallback(async () => {
    const cursor = cursorRef.current;
    if (!cursor || inFlight.current || isLoadingMore) return;
    inFlight.current = true;
    setIsLoadingMore(true);
    try {
      const page = await listConversations({ cursor });
      setItems((current) => {
        const known = new Set(current.map((item) => item.id));
        return [...current, ...page.items.filter((item) => !known.has(item.id))];
      });
      cursorRef.current = page.nextCursor;
      setNextCursor(page.nextCursor);
    } catch (caught) {
      setActionError(isChatError(caught) ? caught.kind : 'unknown');
    } finally {
      inFlight.current = false;
      setIsLoadingMore(false);
    }
  }, [isLoadingMore]);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    try {
      await deleteConversation(id);
      setItems((current) => current.filter((item) => item.id !== id));
      return true;
    } catch (caught) {
      setActionError(isChatError(caught) ? caught.kind : 'unknown');
      return false;
    }
  }, []);

  const patch = useCallback(
    async (id: string, change: { title?: string; spaceId?: string | null }): Promise<boolean> => {
      try {
        const updated = await updateConversation(id, change);
        setItems((current) => current.map((item) => (item.id === id ? updated : item)));
        return true;
      } catch (caught) {
        setActionError(isChatError(caught) ? caught.kind : 'unknown');
        return false;
      }
    },
    [],
  );

  const sections = useMemo(() => groupConversations(items), [items]);

  return {
    items,
    sections,
    hasMore: nextCursor !== null,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    actionError,
    clearActionError: () => setActionError(null),
    refresh,
    retry,
    loadMore,
    remove,
    patch,
  };
}
