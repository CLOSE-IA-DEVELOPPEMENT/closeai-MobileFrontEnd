import { useConnectionStatus } from '@/features/connection';
import { routes } from '@/shared/navigation/routes';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SearchHit, SearchKind } from '../models/offline.types';
import { countLocalConversations } from '../repositories/chat';
import { getLocalDocument } from '../repositories/documents';
import { searchLocal } from '../repositories/search';
import { listLocalSpaces } from '../repositories/spaces';

const KIND_ORDER: SearchKind[] = ['document', 'conversation', 'message', 'reference'];
const DEBOUNCE_MS = 250;

export type SearchGroup = { kind: SearchKind; hits: SearchHit[] };

// Recherche dans les contenus gardés sur le téléphone (documents, conversations, réponses, sources).
// Elle fonctionne avec ou sans réseau : la base locale est toujours disponible.
export function useSearchViewModel() {
  const router = useRouter();
  const connection = useConnectionStatus();
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasContent, setHasContent] = useState<boolean | null>(null);
  const requestId = useRef(0);

  // Y a-t-il quelque chose de synchronisé ? Sinon, hors ligne, il n'y a rien à chercher.
  const checkContent = useCallback(async () => {
    const [spaces, conversations] = await Promise.all([listLocalSpaces(), countLocalConversations()]);
    setHasContent(spaces.length > 0 || conversations > 0);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void checkContent();
    }, [checkContent]),
  );

  useEffect(() => {
    const text = query.trim();
    const current = ++requestId.current;
    if (text.length < 2) {
      setGroups([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      const hits = await searchLocal(text).catch(() => [] as SearchHit[]);
      if (current !== requestId.current) return; // une recherche plus récente est partie
      setGroups(
        KIND_ORDER.map((kind) => ({ kind, hits: hits.filter((hit) => hit.kind === kind) })).filter((group) => group.hits.length > 0),
      );
      setSearching(false);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const open = useCallback(
    async (hit: SearchHit) => {
      if (hit.kind === 'conversation') router.push(routes.conversation(hit.refId));
      else if (hit.kind === 'message') {
        if (hit.conversationId) router.push(routes.conversation(hit.conversationId));
      } else if (hit.kind === 'reference') router.push(routes.reference(hit.refId));
      else {
        const doc = await getLocalDocument(hit.refId);
        router.push(
          routes.document({
            documentId: hit.refId,
            spaceId: hit.spaceId ?? doc?.spaceId ?? '',
            name: hit.title,
            kind: doc?.mimeType.toLowerCase().includes('pdf') === false ? 'image' : 'pdf',
            page: null,
            version: doc?.version ?? null,
          }),
        );
      }
    },
    [router],
  );

  return {
    query,
    setQuery,
    groups,
    searching,
    connection,
    hasContent,
    recheck: checkContent,
    open,
    isTooShort: query.trim().length < 2,
  };
}
