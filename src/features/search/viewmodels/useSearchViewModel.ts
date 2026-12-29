import { listSpaces, type Space } from '@/features/spaces';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isSearchError, type SearchErrorKind, type SearchResult } from '../models/search.types';
import { clearRecentSearches, loadRecentSearches, saveRecentSearch } from '../services/recentSearchStore';
import { searchDocuments } from '../services/searchService';

const MIN_LENGTH = 2;
const DEBOUNCE_MS = 350; // court délai avant l'envoi, pour ne pas interroger le serveur à chaque lettre

export type SearchStatus = 'loading' | 'done' | 'error';

export function useSearchViewModel() {
  const [query, setQuery] = useState('');
  const [spaceId, setSpaceId] = useState<string | null>(null);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState<SearchStatus>('loading');
  const [errorKind, setErrorKind] = useState<SearchErrorKind | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const requestId = useRef(0);

  const term = query.trim();
  // Tant que la saisie est trop courte, l'écran montre les recherches récentes et l'aide.
  const isIdle = term.length < MIN_LENGTH;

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
      const page = await searchDocuments({ query: text, spaceId: space });
      if (id !== requestId.current) return; // une saisie plus récente a pris le relais
      setResults(page.items);
      setStatus('done');
      setRecent(await saveRecentSearch(text));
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

  const retry = useCallback(() => {
    if (!isIdle) void run(term, spaceId);
  }, [isIdle, run, term, spaceId]);

  const clearHistory = useCallback(async () => {
    await clearRecentSearches();
    setRecent([]);
  }, []);

  return {
    query,
    setQuery,
    isIdle,
    spaces,
    spaceId,
    setSpaceId,
    results,
    status,
    errorKind,
    recent,
    retry,
    clearHistory,
    searchedTerm: term,
  };
}
