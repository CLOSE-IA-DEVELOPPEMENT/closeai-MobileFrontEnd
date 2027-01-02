import { HIT_END, HIT_START, type SearchHit } from '@/features/offline/models/offline.types';
import { searchLocal } from '@/features/offline/repositories/search';
import { getLocalSpace } from '@/features/offline/repositories/spaces';
import type { SearchResult, SearchResultType } from '../models/search.types';

const clean = (text: string) => text.split(HIT_START).join('').split(HIT_END).join('');

async function toResult(hit: SearchHit, spaceNames: Map<string, string | null>): Promise<SearchResult> {
  const type: SearchResultType = hit.kind;
  let spaceName: string | null = null;
  if (hit.spaceId) {
    if (!spaceNames.has(hit.spaceId)) spaceNames.set(hit.spaceId, (await getLocalSpace(hit.spaceId))?.name ?? null);
    spaceName = spaceNames.get(hit.spaceId) ?? null;
  }
  const mime = hit.extra?.mimeType?.toLowerCase() ?? '';
  return {
    id: `local:${hit.kind}:${hit.refId}`,
    type,
    origin: 'local',
    title: clean(hit.title),
    conversationId: hit.kind === 'conversation' ? hit.refId : hit.conversationId,
    documentId: hit.kind === 'document' ? hit.refId : hit.kind === 'reference' ? hit.refId : '',
    spaceId: hit.spaceId ?? '',
    spaceName,
    documentName: hit.kind === 'document' ? clean(hit.title) : '',
    version: hit.extra?.version ?? null,
    kind: mime.startsWith('image/') ? 'image' : 'pdf',
    page: hit.extra?.page ?? null,
    excerpt: hit.kind === 'document' ? '' : clean(hit.snippet),
  };
}

// Recherche dans la base du téléphone : documents (par nom), conversations, réponses et sources déjà synchronisés.
// Ne lève jamais d'erreur : sans base locale, la liste est simplement vide.
export async function searchOnDevice(query: string, spaceId: string | null): Promise<SearchResult[]> {
  try {
    const hits = await searchLocal(query, { spaceId, limit: 40 });
    const names = new Map<string, string | null>();
    return await Promise.all(hits.map((hit) => toResult(hit, names)));
  } catch {
    return [];
  }
}
