import type { ChatMockScenario } from '@/shared/api/sseClient.types';

// Développement seulement (mode simulé) : choisit le scénario d'après la question,
// pour pouvoir montrer chaque état sans toucher au code.
// « hors corpus » → réponse insuffisante · « erreur réseau » · « erreur serveur » · « lent ».
export function scenarioForQuestion(question: string): ChatMockScenario | undefined {
  const q = question.toLowerCase();
  if (q.includes('hors corpus')) return 'out-of-corpus';
  if (q.includes('erreur réseau') || q.includes('erreur reseau')) return 'network-error';
  if (q.includes('erreur serveur')) return 'server-error';
  if (q.includes('lent')) return 'slow';
  return undefined;
}
