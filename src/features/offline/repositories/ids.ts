// Identifiants générés sur le téléphone (jamais en conflit avec ceux du serveur).
export function newLocalId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export const LOCAL_CONVERSATION_PREFIX = 'localconv';
export const PENDING_QUESTION_PREFIX = 'q';

export const isLocalConversationId = (id: string) => id.startsWith(`${LOCAL_CONVERSATION_PREFIX}_`);
export const isPendingQuestionId = (id: string) => id.startsWith(`${PENDING_QUESTION_PREFIX}_`);

export const nowIso = () => new Date().toISOString();
