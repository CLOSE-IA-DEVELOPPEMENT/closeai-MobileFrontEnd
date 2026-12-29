// Un passage trouvé dans un document. Forme proposée au backend (contrat de recherche, à valider).
// passage = extrait d'un document trouvé par le serveur ; les autres types viennent du téléphone.
export type SearchResultType = 'passage' | 'document' | 'conversation' | 'message' | 'reference';

export type SearchResult = {
  id: string;
  type: SearchResultType;
  origin: 'server' | 'local';
  title: string; // nom du document, titre de la conversation, etc.
  conversationId?: string | null;
  documentId: string;
  spaceId: string;
  spaceName: string | null;
  documentName: string; // nom du fichier, extension comprise
  version: string | null;
  kind: 'pdf' | 'image';
  page: number | null; // null pour une image
  excerpt: string;
};

export type SearchPage = { items: SearchResult[]; nextCursor: string | null };

export type SearchParams = {
  query: string;
  spaceId?: string | null; // absent ou null = tous les espaces autorisés
  limit?: number;
  cursor?: string | null;
};

export type SearchErrorKind =
  | 'network'
  | 'unauthenticated'
  | 'forbidden'
  | 'not_found'
  | 'unavailable'
  | 'unknown';

export type SearchError = Error & { kind: SearchErrorKind };

export function createSearchError(kind: SearchErrorKind): SearchError {
  return Object.assign(new Error(kind), { kind });
}

export function isSearchError(value: unknown): value is SearchError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}
