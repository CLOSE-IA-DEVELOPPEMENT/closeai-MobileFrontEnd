export const DEFAULT_TITLE = 'Nouvelle conversation';

// Titre proposé d'après la première question (50 caractères au plus, coupé sur un mot).
export function titleFromQuestion(question: string): string {
  const clean = question.replace(/\s+/g, ' ').trim();
  if (clean.length <= 50) return clean;
  const cut = clean.slice(0, 50);
  const space = cut.lastIndexOf(' ');
  return `${(space > 20 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
