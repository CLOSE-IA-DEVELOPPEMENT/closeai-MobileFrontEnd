export type DocumentStatus =
  | 'pending'
  | 'ocr'
  | 'segmenting'
  | 'indexing'
  | 'available'
  | 'error';

export type DocumentItem = {
  id: string;
  spaceId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  createdAt: string; // date ISO 8601, ex. "2026-11-02T09:30:00Z"
  // Version courante annoncée par le serveur (absente : inconnue).
  version?: string | null;
  // Le fichier est gardé sur le téléphone.
  availableOffline?: boolean;
  // Noms de mes groupes auxquels ce document est destiné (vide : toute l'école ou document privé).
  groups?: string[];
  // Métadonnées saisies à l'import (facultatives).
  author?: string | null;
  documentDate?: string | null; // date du document, ex. "2026-09-01"
  tags?: string[];
};

// Un document « disponible » ou « en erreur » ne changera plus de statut :
// c'est à ce moment qu'on arrêtera de redemander son état au serveur.
export function isFinalStatus(status: DocumentStatus): boolean {
  return status === 'available' || status === 'error';
}

export type DocumentsErrorKind = 'network' | 'forbidden' | 'unknown';
export type DocumentsError = Error & { kind: DocumentsErrorKind };

export function createDocumentsError(kind: DocumentsErrorKind): DocumentsError {
  return Object.assign(new Error(kind), { kind });
}
export function isDocumentsError(value: unknown): value is DocumentsError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}
