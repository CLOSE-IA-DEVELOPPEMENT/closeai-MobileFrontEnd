import type { Message } from './chat.types';

// Pourquoi une réponse s'est arrêtée (affiché sous la réponse, avec « Réessayer »).
export type FailureKind = 'network' | 'interrupted' | 'timeout' | 'server' | 'unsupported';

// Un message tel qu'affiché : le message du contrat + l'état local de l'écran.
export type ChatMessage = Message & {
  failure?: FailureKind;
  // Question écrite hors ligne : elle part dès le retour du réseau.
  queued?: boolean;
};
