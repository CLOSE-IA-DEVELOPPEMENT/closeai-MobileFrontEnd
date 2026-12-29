import type { OutboxCounts } from '../models/offline.types';
import { countOutbox } from '../repositories/outbox';

// Nombre d'éléments en attente d'envoi, partagé par tous les écrans (menu, espaces, écran « Questions en attente »).
let counts: OutboxCounts = { questions: 0, actions: 0, sending: 0, failed: 0 };
const listeners = new Set<() => void>();

export const getOutboxCounts = () => counts;

export function subscribeOutbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function refreshOutboxCounts(): Promise<OutboxCounts> {
  const next = await countOutbox();
  if (
    next.questions !== counts.questions ||
    next.actions !== counts.actions ||
    next.sending !== counts.sending ||
    next.failed !== counts.failed
  ) {
    counts = next;
    listeners.forEach((listener) => listener());
  }
  return counts;
}

// Prévient les écrans qu'une file a changé (même si les nombres sont identiques : texte modifié, etc.).
const changeListeners = new Set<() => void>();
export function onOutboxChanged(listener: () => void): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}
export function notifyOutboxChanged(): void {
  changeListeners.forEach((listener) => listener());
  void refreshOutboxCounts();
}
