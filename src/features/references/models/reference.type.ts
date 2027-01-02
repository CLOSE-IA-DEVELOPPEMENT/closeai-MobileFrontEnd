export type ReferenceKind = 'pdf' | 'image';


export type Reference = {
  id: string;
  marker: number; 
  documentId: string; 
  spaceId: string;
  documentName: string; 
  version: string;
  kind: ReferenceKind; 
  page: number | null; 
  excerpt: string; 
  // Nom de l'espace du document (absent des anciennes réponses).
  spaceName?: string | null;
};

export type ReferencesErrorKind = 'network' | 'forbidden' | 'not_found' | 'unknown';
export type ReferencesError = Error & { kind: ReferencesErrorKind };

export function createReferencesError(kind: ReferencesErrorKind): ReferencesError {
  return Object.assign(new Error(kind), { kind });
}

export function isReferencesError(value: unknown): value is ReferencesError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}