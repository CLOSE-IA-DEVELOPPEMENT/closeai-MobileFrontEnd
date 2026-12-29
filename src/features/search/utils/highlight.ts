export type Segment = { text: string; match: boolean };

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Version sans accent ni majuscule, de même longueur que l'original (une lettre = une lettre),
// pour retrouver « complexité » quand on a tapé « complexite ».
function fold(text: string): string {
  let out = '';
  for (const char of text) {
    const base = char.normalize('NFD')[0] ?? char;
    out += base.toLowerCase().length === 1 ? base.toLowerCase() : char;
  }
  return out;
}

// Découpe un texte en segments, en marquant les mots de la recherche (sans tenir compte de la casse ni des accents).
export function splitHighlight(text: string, query: string): Segment[] {
  const terms = fold(query)
    .trim()
    .split(/\s+/)
    .filter((term) => term.length >= 2)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (terms.length === 0) return [{ text, match: false }];

  const folded = fold(text);
  if (folded.length !== text.length) return [{ text, match: false }];
  const regex = new RegExp(terms.join('|'), 'g');
  const segments: Segment[] = [];
  let last = 0;
  for (const found of folded.matchAll(regex)) {
    const start = found.index ?? 0;
    if (start > last) segments.push({ text: text.slice(last, start), match: false });
    segments.push({ text: text.slice(start, start + found[0].length), match: true });
    last = start + found[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), match: false });
  return segments.length > 0 ? segments : [{ text, match: false }];
}
