import { isOnline } from '@/features/connection/services/connectionStore';
import { isSearchError, type SearchErrorKind, type SearchResult } from '../models/search.types';
import { searchOnDevice } from './localSearchService';
import { searchDocuments } from './searchService';

export type SearchOutcome = {
  items: SearchResult[];
  nextCursor: string | null;
  // 'device' : le serveur n'a pas pu répondre, seuls les contenus du téléphone ont été interrogés.
  source: 'server' | 'device';
  // Raison pour laquelle le serveur n'a pas répondu (null si tout va bien ou si on est hors ligne).
  serverError: SearchErrorKind | null;
};

// Recherche unifiée.
// - Le téléphone est toujours interrogé (conversations, réponses, sources, documents synchronisés).
// - En ligne, le serveur ajoute les passages trouvés dans les documents (avec la page).
// - Sans réseau, ou si le serveur est indisponible, on garde les résultats du téléphone.
export async function searchAll(params: { query: string; spaceId: string | null; cursor?: string | null }): Promise<SearchOutcome> {
  const first = !params.cursor;
  const local = first ? await searchOnDevice(params.query, params.spaceId) : [];

  if (!isOnline()) return { items: local, nextCursor: null, source: 'device', serverError: null };

  try {
    const page = await searchDocuments({ query: params.query, spaceId: params.spaceId, cursor: params.cursor ?? null });
    // Un document trouvé par le serveur (avec sa page) remplace sa version « nom seulement » du téléphone.
    const serverDocs = new Set(page.items.map((item) => item.documentId));
    const kept = local.filter((item) => !(item.type === 'document' && serverDocs.has(item.documentId)));
    return { items: [...page.items, ...kept], nextCursor: page.nextCursor, source: 'server', serverError: null };
  } catch (caught) {
    if (params.cursor) throw caught;
    return {
      items: local,
      nextCursor: null,
      source: 'device',
      serverError: isSearchError(caught) ? caught.kind : 'unknown',
    };
  }
}
