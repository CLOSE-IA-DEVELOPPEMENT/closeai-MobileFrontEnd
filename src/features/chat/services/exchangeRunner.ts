import { streamAnswer } from '@/shared/api/sseClient';
import type { ChatMockScenario, StreamOutcome } from '@/shared/api/sseClient.types';
import type { ChatMessage } from '../models/chatState';
import { applyStreamEvent } from '../utils/applyStreamEvent';

type Params = {
  conversationId: string;
  question: string;
  // Applique un changement à la réponse en cours d'écriture.
  update: (change: (message: ChatMessage) => ChatMessage) => void;
  signal?: AbortSignal;
  scenario?: ChatMockScenario;
  // Langue imposée pour la réponse (absente : langue de la question).
  language?: string;
  clientMessageId?: string;
  // Appelé à la fin normale : identifiants des deux messages enregistrés par le serveur.
  onDone?: (ids: { messageId?: string; userMessageId?: string }) => void;
  // Injectable pour les tests.
  stream?: typeof streamAnswer;
};

// Envoie la question et fait avancer la réponse au fil des événements.
export async function runExchange({
  conversationId,
  question,
  update,
  signal,
  scenario,
  language,
  clientMessageId,
  onDone,
  stream = streamAnswer,
}: Params): Promise<StreamOutcome> {
  return stream({
    conversationId,
    question,
    signal,
    scenario,
    language,
    clientMessageId,
    onEvent: (event) => {
      if (event.type === 'done') onDone?.({ messageId: event.messageId, userMessageId: event.userMessageId });
      update((message) => applyStreamEvent(message, event));
    },
  });
}
