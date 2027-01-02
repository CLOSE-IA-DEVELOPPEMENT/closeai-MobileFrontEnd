import type { Message } from '../models/chat.types';
import type { ChatMessage } from '../models/chatState';

// Le flux ne donne pas l'identifiant du message : après « done », on relit la fin de
// l'historique et on remplace les identifiants locaux (utiles pour Enregistrer et Signaler).
// Ne remplace que si le serveur a bien la même paire question/réponse en dernier.
export function adoptServerIds(local: ChatMessage[], server: Message[]): ChatMessage[] {
  if (local.length < 2 || server.length < 2) return local;
  const [localUser, localAssistant] = local.slice(-2);
  const [serverUser, serverAssistant] = server.slice(-2);
  if (localUser.role !== 'user' || localAssistant.role !== 'assistant') return local;
  if (serverUser.role !== 'user' || serverAssistant.role !== 'assistant') return local;
  if (serverUser.content.trim() !== localUser.content.trim()) return local;
  return local.map((message) => {
    if (message === localUser) return { ...message, id: serverUser.id };
    if (message === localAssistant) return { ...message, id: serverAssistant.id };
    return message;
  });
}

export function isLocalId(id: string): boolean {
  return id.startsWith('local_');
}
