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
  stream = streamAnswer,
}: Params): Promise<StreamOutcome> {
  return stream({
    conversationId,
    question,
    signal,
    scenario,
    onEvent: (event) => update((message) => applyStreamEvent(message, event)),
  });
}
