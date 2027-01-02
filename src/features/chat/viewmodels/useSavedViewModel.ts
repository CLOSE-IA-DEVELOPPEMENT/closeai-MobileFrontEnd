import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { isChatError, type ChatError, type Message } from '../models/chat.types';
import { listSavedMessages } from '../services/conversationService';
import { unsaveMessage } from '../services/messageActionService';

type ErrorKind = ChatError['kind'];

export function useSavedViewModel() {
  const [items, setItems] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<ErrorKind | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const focused = useRef(false);
  const loadedOnce = useRef(false);
  const inFlight = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'pull' | 'silent') => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (mode === 'pull') setIsRefreshing(true);
    try {
      const page = await listSavedMessages();
      if (!focused.current) return;
      setItems(page.items);
      setNextCursor(page.nextCursor);
      setError(null);
    } catch (caught) {
      if (focused.current && mode !== 'silent') setError(isChatError(caught) ? caught.kind : 'unknown');
    } finally {
      inFlight.current = false;
      if (focused.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      void load(loadedOnce.current ? 'silent' : 'initial');
      loadedOnce.current = true;
      return () => {
        focused.current = false;
      };
    }, [load]),
  );

  const loadMore = useCallback(async () => {
    if (!nextCursor || inFlight.current) return;
    inFlight.current = true;
    setIsLoadingMore(true);
    try {
      const page = await listSavedMessages({ cursor: nextCursor });
      setItems((current) => {
        const known = new Set(current.map((item) => item.id));
        return [...current, ...page.items.filter((item) => !known.has(item.id))];
      });
      setNextCursor(page.nextCursor);
    } catch {
      // La liste déjà affichée reste ; l'utilisateur peut tirer pour actualiser.
    } finally {
      inFlight.current = false;
      setIsLoadingMore(false);
    }
  }, [nextCursor]);

  // Retire l'enregistrement : la ligne disparaît tout de suite, et revient si le serveur refuse.
  const remove = useCallback(async (message: Message): Promise<boolean> => {
    setItems((current) => current.filter((item) => item.id !== message.id));
    try {
      await unsaveMessage(message.id);
      return true;
    } catch {
      setItems((current) => (current.some((item) => item.id === message.id) ? current : [message, ...current]));
      return false;
    }
  }, []);

  return {
    items,
    isLoading,
    isRefreshing,
    isLoadingMore,
    hasMore: nextCursor !== null,
    error,
    refresh: () => load('pull'),
    retry: () => {
      setError(null);
      setIsLoading(true);
      void load('initial');
    },
    loadMore,
    remove,
  };
}
