// Découpe le texte d'une réponse : texte simple, **gras** et marqueurs de source [1].
export type Segment =
  | { kind: 'text'; value: string }
  | { kind: 'bold'; value: string }
  | { kind: 'marker'; marker: number };

// Accepte aussi « [Source 1] » : certains modèles écrivent encore le mot.
const PATTERN = /\*\*([^*\n]+)\*\*|\[(?:Source\s*)?(\d{1,2})\]/gi;

export function splitSegments(content: string, knownMarkers: readonly number[]): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  const push = (value: string) => {
    if (!value) return;
    const previous = out[out.length - 1];
    if (previous && previous.kind === 'text') previous.value += value;
    else out.push({ kind: 'text', value });
  };

  for (const match of content.matchAll(PATTERN)) {
    const index = match.index ?? 0;
    push(content.slice(last, index));
    if (match[1] !== undefined) {
      out.push({ kind: 'bold', value: match[1] });
    } else {
      const marker = Number(match[2]);
      // Un [n] sans source correspondante reste du texte : on n'invente pas de lien.
      if (knownMarkers.includes(marker)) out.push({ kind: 'marker', marker });
      else push(match[0]);
    }
    last = index + match[0].length;
  }
  push(content.slice(last));
  return out;
}

// Texte brut pour Copier et Partager : sans le gras, marqueurs conservés.
export function toPlainText(content: string): string {
  return content.replace(/\*\*([^*\n]+)\*\*/g, '$1').trim();
}
// Texte lu à voix haute : sans le gras ni les marqueurs [1] [2], qu'on ne veut pas entendre.
export function toSpeechText(content: string): string {
  return content
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/\s*\[(?:Source\s*)?\d{1,2}\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}
