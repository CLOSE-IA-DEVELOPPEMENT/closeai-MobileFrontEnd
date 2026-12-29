export type Segment = { text: string; match: boolean };

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Découpe un texte en segments, en marquant les mots de la recherche (sans tenir compte de la casse).
export function splitHighlight(text: string, query: string): Segment[] {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter((term) => term.length >= 2)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (terms.length === 0) return [{ text, match: false }];

  // Avec un groupe capturant, les segments d'indice impair sont les correspondances.
  const parts = text.split(new RegExp(`(${terms.join('|')})`, 'gi'));
  return parts
    .map((part, index) => ({ text: part, match: index % 2 === 1 }))
    .filter((segment) => segment.text.length > 0);
}
