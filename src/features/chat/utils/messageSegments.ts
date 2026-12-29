// Découpe le texte d'une réponse : texte simple, **gras**, *italique*, `code` et marqueurs de source [1].
export type Segment =
  | { kind: 'text'; value: string }
  | { kind: 'bold'; value: string }
  | { kind: 'italic'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'marker'; marker: number };

// Groupes : 1 = gras, 2 = italique, 3 = code, 4 = numéro de source.
// L'italique exige un caractère non vide collé aux deux étoiles : « 2 * 3 * 4 » reste du texte.
// Accepte aussi « [Source 1] » : certains modèles écrivent encore le mot.
const PATTERN =
  /\*\*([^*\n]+)\*\*|\*([^*\s](?:[^*\n]*?[^*\s])?)\*|`([^`\n]+)`|\[(?:Source\s*)?(\d{1,2})\]/gi;

// Listes et titres écrits en Markdown : « * item » ou « - item » deviennent « • item »,
// « ## Titre » devient un titre en gras. Les marqueurs bruts ne s'affichent jamais.
function normalize(content: string): string {
  return content
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+(.+)$/gm, '**$1**')
    .replace(/^[ \t]*[*-][ \t]+/gm, '• ');
}

export function splitSegments(content: string, knownMarkers: readonly number[]): Segment[] {
  const text = normalize(content);
  const out: Segment[] = [];
  let last = 0;
  const push = (value: string) => {
    if (!value) return;
    const previous = out[out.length - 1];
    if (previous && previous.kind === 'text') previous.value += value;
    else out.push({ kind: 'text', value });
  };

  for (const match of text.matchAll(PATTERN)) {
    const index = match.index ?? 0;
    push(text.slice(last, index));
    if (match[1] !== undefined) {
      out.push({ kind: 'bold', value: match[1] });
    } else if (match[2] !== undefined) {
      out.push({ kind: 'italic', value: match[2] });
    } else if (match[3] !== undefined) {
      out.push({ kind: 'code', value: match[3] });
    } else {
      const marker = Number(match[4]);
      // Un [n] sans source correspondante reste du texte : on n'invente pas de lien.
      if (knownMarkers.includes(marker)) out.push({ kind: 'marker', marker });
      else push(match[0]);
    }
    last = index + match[0].length;
  }
  push(text.slice(last));
  return out;
}

// Retire la mise en forme (gras, italique, code) en gardant le contenu.
function stripFormatting(content: string): string {
  return normalize(content)
    .replace(/```[a-z0-9_-]*\n?/gi, '')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/\*([^*\s](?:[^*\n]*?[^*\s])?)\*/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1');
}

// Texte brut pour Copier et Partager : sans la mise en forme, marqueurs [1] conservés.
export function toPlainText(content: string): string {
  return stripFormatting(content).trim();
}

// Guillemets de tous types : la synthèse vocale les lit (« guillemets ») au lieu de les ignorer.
const QUOTES = /["«»“”„‟]/g;

// Texte lu à voix haute : sans mise en forme, sans guillemets, sans marqueurs [1] [2].
// Chaque ligne se termine par une ponctuation pour que la voix marque une pause entre les éléments d'une liste.
export function toSpeechText(content: string): string {
  const cleaned = stripFormatting(content)
    .replace(/\s*\[(?:Source\s*)?\d{1,2}\]/gi, '')
    .replace(QUOTES, '')
    .replace(/\b_([^_\n]+)_\b/g, '$1')
    .replace(/[*`#•]/g, '');
  return cleaned
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((line) => (/[.!?:;,]$/.test(line) ? line : `${line}.`))
    .join(' ')
    .trim();
}
