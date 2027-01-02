import { CLIENT_ERROR, type StreamEvent } from '@/shared/api/sseClient.types';
import type { ChatMessage, FailureKind } from '../models/chatState';

export function failureFromCode(code?: string): FailureKind {
  switch (code) {
    case CLIENT_ERROR.network:
      return 'network';
    case CLIENT_ERROR.interrupted:
      return 'interrupted';
    case CLIENT_ERROR.timeout:
      return 'timeout';
    case CLIENT_ERROR.unsupported:
      return 'unsupported';
    case 'HTTP_403':
      return 'forbidden';
    case 'RATE_LIMITED':
    case 'HTTP_429':
      return 'rate_limited';
    default:
      return 'server';
  }
}

// Applique un événement du flux à la réponse en cours. Fonction pure.
export function applyStreamEvent(message: ChatMessage, event: StreamEvent): ChatMessage {
  switch (event.type) {
    case 'references':
      return { ...message, references: event.references };
    case 'text':
      return { ...message, content: message.content + event.delta, status: 'streaming' };
    case 'insufficient':
      // Pas de source : on n'affiche jamais de références avec ce message.
      return { ...message, status: 'insufficient', references: [] };
    case 'done':
      return message.status === 'insufficient' || message.status === 'error'
        ? message
        : { ...message, status: 'done' };
    case 'error':
      // Le texte déjà reçu est conservé.
      return { ...message, status: 'error', failure: failureFromCode(event.code) };
  }
}

// Après un clic sur « Arrêter » : on garde le texte reçu, sinon la réponse vide disparaît.
export function settleAborted(message: ChatMessage): ChatMessage | null {
  if (message.content.trim() === '' && message.references.length === 0) return null;
  return { ...message, status: 'done' };
}
