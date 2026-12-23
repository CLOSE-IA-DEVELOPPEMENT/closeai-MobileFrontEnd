import type { Reference } from '@/features/references';

// Événements que le client de streaming remet au chat (Mobile 1), dans l'ordre d'arrivée.
// Format à confirmer avec le backend (voir la liste de questions du sprint 2).
export type StreamEvent =
  | { type: 'text'; delta: string } // morceau de texte à ajouter à la réponse
  | { type: 'references'; references: Reference[] } // les sources citées [1] [2]…
  | { type: 'insufficient' } // « je ne trouve pas d'information suffisante » : aucune référence
  | { type: 'done' } // fin normale du flux
  | { type: 'error'; message: string; code?: string }; // erreur signalée par le serveur