import { logActivity } from '@/features/history/services/activityLog';
import { useConnectionStatus } from '@/features/connection';
import { countLocalConversations } from '@/features/offline/repositories/chat';
import { listLocalSpaces } from '@/features/offline/repositories/spaces';
import { listSpaces, type Space } from '@/features/spaces';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isSearchError, type SearchErrorKind, type SearchResult } from '../models/search.types';
import { clearRecentSearches, loadRecentSearches, saveRecentSearch } from '../services/recentSearchStore';
import { searchAll } from '../services/searchAll';

const MIN_LENGTH = 2;
const DEBOUNCE_MS = 350; // court délai avant l'envoi, pour ne pas interroger le serveur à chaque lettre

export type SearchStatus = 'loading' | 'done' | 'error';
export type TypeFilter = 'all' | 'documents' | 'chats';
export type FormatFilter = 'all' | 'pdf' | 'image';

const isDocumentLike = (item: SearchResult) =>
  item.type === 'passage' || item.type === 'document' || item.type === 'reference';

export function useSearchViewModel(initialQuery = '') {
  const connection = useConnectionStatus();
  const [query, setQuery] = useState(initialQuery);
  const [spaceId, setSpaceId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [status, setStatus] = useState<SearchStatus>('loading');
  const [errorKind, setErrorKind] = useState<SearchErrorKind | null>(null);
  const [fromDevice, setFromDevice] = useState(false);
  const [serverError, setServerError] = useState<SearchErrorKind | null>(null);
  const [hasLocalContent, setHasLocalContent] = useState<boolean | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const requestId = useRef(0);

  const term = query.trim();
  // Tant que la saisie est trop courte, l'écran montre les recherches récentes et l'aide.
  const isIdle = term.length < MIN_LENGTH;
  const offline = connection === 'offline';

  // Y a-t-il des contenus sur le téléphone ? Sinon, hors ligne, il n'y a rien à chercher.
  const checkLocalContent = useCallback(async () => {
    try {
      const [localSpaces, conversations] = await Promise.all([listLocalSpaces(), countLocalConversations()]);
      setHasLocalContent(localSpaces.length > 0 || conversations > 0);
    } catch {
      setHasLocalContent(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void checkLocalContent();
    }, [checkLocalContent]),
  );

  useEffect(() => {
    let active = true;
    listSpaces()
      .then((data) => {
        if (active) setSpaces(data);
      })
      .catch(() => {
        // Le filtre par espace reste simplement limité à « Tous les espaces ».
      });
    loadRecentSearches().then((data) => {
      if (active) setRecent(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const run = useCallback(async (text: string, space: string | null) => {
    const id = ++requestId.current;
    setStatus('loading');
    setErrorKind(null);
    try {
      const outcome = await searchAll({ query: text, spaceId: space });
      if (id !== requestId.current) return; // une saisie plus récente a pris le relais
      setResults(outcome.items);
      setNextCursor(outcome.nextCursor);
      setFromDevice(outcome.source === 'device');
      setServerError(outcome.serverError);
      setStatus('done');
      if (outcome.items.length > 0) {
        setRecent(await saveRecentSearch(text));
        void logActivity({ kind: 'search', title: text, target: { type: 'search', query: text } });
      }
    } catch (caught) {
      if (id !== requestId.current) return;
      setErrorKind(isSearchError(caught) ? caught.kind : 'unknown');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (isIdle) return;
    const timer = setTimeout(() => void run(term, spaceId), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [term, spaceId, isIdle, run]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || isLoadingMore || status !== 'done') return;
    const id = requestId.current;
    setIsLoadingMore(true);
    try {
      const outcome = await searchAll({ query: term, spaceId, cursor: nextCursor });
      if (id !== requestId.current) return;
      setResults((current) => {
        const known = new Set(current.map((item) => item.id));
        return [...current, ...outcome.items.filter((item) => !known.has(item.id))];
      });
      setNextCursor(outcome.nextCursor);
    } catch {
      setNextCursor(null); // pas de page suivante disponible pour le moment
    } finally {
      setIsLoadingMore(false);
    }
  }, [nextCursor, isLoadingMore, status, term, spaceId]);

  const retry = useCallback(() => {
    void checkLocalContent();
    if (!isIdle) void run(term, spaceId);
  }, [checkLocalContent, isIdle, run, term, spaceId]);

  const clearHistory = useCallback(async () => {
    await clearRecentSearches();
    setRecent([]);
  }, []);

  const visible = results.filter((item) => {
    const typeOk = typeFilter === 'all' ? true : typeFilter === 'documents' ? isDocumentLike(item) : !isDocumentLike(item);
    const formatOk = formatFilter === 'all' ? true : isDocumentLike(item) ? item.kind === formatFilter : false;
    return typeOk && formatOk;
  });

  return {
    query,
    setQuery,
    isIdle,
    spaces,
    spaceId,
    setSpaceId,
    typeFilter,
    setTypeFilter,
    formatFilter,
    setFormatFilter,
    results: visible,
    status,
    errorKind,
    recent,
    retry,
    clearHistory,
    searchedTerm: term,
    offline,
    fromDevice,
    serverError,
    hasMore: nextCursor !== null,
    isLoadingMore,
    loadMore,
    // Hors ligne et rien de synchronisé : écran « Pas de connexion internet » de la maquette.
    nothingToSearch: offline && hasLocalContent === false,
  };
}
