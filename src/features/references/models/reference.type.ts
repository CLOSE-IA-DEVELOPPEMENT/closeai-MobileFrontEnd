// Une référence = la preuve derrière un marqueur [n] dans la réponse de l'IA.
// Exemple : « Le retard est interdit [1] » → la référence 1 est l'extrait du règlement qui le dit.

export type ReferenceKind = 'pdf' | 'image';

export type Reference = {
  id: string;            // identifiant de la référence (sert à la route references/[id])
  marker: number;        // le n du marqueur [n] dans le texte : 1, 2, 3…
  documentId: string;    // le document concerné
  spaceId: string;       // l'espace qui contient ce document
  documentName: string;  // nom affiché, ex. « Reglement_interieur_2026.pdf »
  version: string;       // version du document, ex. « v2 »
  kind: ReferenceKind;   // 'pdf' ou 'image' : décide du visualiseur à ouvrir
  page: number | null;   // numéro de page pour un PDF ; null pour une image
  excerpt: string;       // l'extrait de texte qui justifie la phrase
};

// Pourquoi une source peut ne plus s'ouvrir
export type ReferenceUnavailableReason = 'deleted' | 'access_denied';

export type ReferencesErrorKind = 'network' | 'forbidden' | 'not_found' | 'unknown';
export type ReferencesError = Error & { kind: ReferencesErrorKind };

export function createReferencesError(kind: ReferencesErrorKind): ReferencesError {
  return Object.assign(new Error(kind), { kind });
}
export function isReferencesError(value: unknown): value is ReferencesError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}