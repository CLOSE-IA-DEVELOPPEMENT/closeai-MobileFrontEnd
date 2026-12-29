import type { Reference } from '@/features/references';
import type { RawSseEvent } from './sseParser';
import type { StreamEvent } from './sseClient.types';

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Traduit un événement brut du serveur en événement du chat.
// Hypothèse de format (à confirmer avec le backend) :
//   event: text         data: {"delta":"Bonjour"}
//   event: references   data: [ {...}, {...} ]  ou  {"references":[...]}
//   event: insufficient data: {}
//   event: done         data: {}
//   event: error        data: {"message":"...","code":"..."}
// Un événement inconnu est ignoré (renvoie null) : le serveur peut en ajouter sans casser l'application.
export function toStreamEvent(raw: RawSseEvent): StreamEvent | null {
  switch (raw.event) {
    case 'text': {
      const payload = parseJson(raw.data);
      if (isRecord(payload)) {
        const piece = payload.delta ?? payload.text;
        return typeof piece === 'string' ? { type: 'text', delta: piece } : null;
      }
      // Pas du JSON : le serveur a envoyé le texte tel quel.
      return { type: 'text', delta: raw.data };
    }
    case 'references': {
      const payload = parseJson(raw.data);
      const list = Array.isArray(payload) ? payload : isRecord(payload) ? payload.references : undefined;
      if (!Array.isArray(list)) return null;
      const references = list.filter(
        (item): item is Reference => isRecord(item) && typeof item.id === 'string',
      );
      return { type: 'references', references };
    }
    case 'insufficient':
      return { type: 'insufficient' };
    case 'done': {
      const payload = parseJson(raw.data);
      const record = isRecord(payload) ? payload : {};
      return {
        type: 'done',
        ...(typeof record.messageId === 'string' ? { messageId: record.messageId } : {}),
        ...(typeof record.userMessageId === 'string' ? { userMessageId: record.userMessageId } : {}),
      };
    }
    case 'error': {
      const payload = parseJson(raw.data);
      if (isRecord(payload)) {
        return {
          type: 'error',
          message: typeof payload.message === 'string' ? payload.message : '',
          code: typeof payload.code === 'string' ? payload.code : undefined,
        };
      }
      return { type: 'error', message: raw.data };
    }
    default:
      return null;
  }
}