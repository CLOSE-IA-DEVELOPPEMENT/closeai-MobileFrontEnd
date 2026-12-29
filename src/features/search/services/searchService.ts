import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isAxiosError } from 'axios';
import {
  createSearchError,
  type SearchError,
  type SearchPage,
  type SearchParams,
  type SearchResult,
} from '../models/search.types';

// Données simulées : chargées en développement seulement, jamais dans l'application publiée.
const mock: typeof import('../mocks/searchMock') | null = __DEV__
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? require('../mocks/searchMock')
  : null;

// Seul endroit à adapter quand le contrat de recherche sera définitif.
function mapResult(raw: unknown): SearchResult | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.documentId !== 'string' || typeof r.excerpt !== 'string') {
    return null;
  }
  const documentName = typeof r.documentName === 'string' ? r.documentName : '';
  return {
    id: r.id,
    type: 'passage',
    origin: 'server',
    title: documentName,
    documentId: r.documentId,
    spaceId: String(r.spaceId ?? ''),
    spaceName: typeof r.spaceName === 'string' ? r.spaceName : null,
    documentName: typeof r.documentName === 'string' ? r.documentName : '',
    version: typeof r.version === 'string' ? r.version : null,
    kind: r.kind === 'image' ? 'image' : 'pdf',
    page: typeof r.page === 'number' ? r.page : null,
    excerpt: r.excerpt,
  };
}

function toSearchError(error: unknown): SearchError {
  if (isAxiosError(error)) {
    if (!error.response) return createSearchError('network');
    switch (error.response.status) {
      case 401:
        return createSearchError('unauthenticated');
      case 403:
        return createSearchError('forbidden');
      case 404:
        return createSearchError('not_found');
      case 503:
        return createSearchError('unavailable');
    }
  }
  return createSearchError('unknown');
}

// GET /api/search?q=...&spaceId=...&limit=...&cursor=... (route à confirmer avec le backend).
// Les droits sont contrôlés côté serveur : le mobile ne filtre rien.
export async function searchDocuments(params: SearchParams): Promise<SearchPage> {
  const query = params.query.trim();
  if (query.length < 2) return { items: [], nextCursor: null };

  if (!isApiConfigured) {
    if (!mock) throw createSearchError('unknown');
    return { items: mock.mockSearch(query, params.spaceId ?? null), nextCursor: null };
  }

  try {
    const { data } = await httpClient.get<{ items?: unknown[]; nextCursor?: unknown }>('/search', {
      params: {
        q: query,
        limit: params.limit ?? 20,
        ...(params.spaceId ? { spaceId: params.spaceId } : {}),
        ...(params.cursor ? { cursor: params.cursor } : {}),
      },
    });
    const items = Array.isArray(data?.items)
      ? data.items.map(mapResult).filter((item): item is SearchResult => item !== null)
      : [];
    return {
      items,
      nextCursor: typeof data?.nextCursor === 'string' ? data.nextCursor : null,
    };
  } catch (error) {
    throw toSearchError(error);
  }
}
