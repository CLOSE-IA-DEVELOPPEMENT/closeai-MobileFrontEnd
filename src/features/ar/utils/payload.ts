import { parseEquipmentCode } from '@/features/assistance/utils/equipmentCode';

// Contenu des codes QR collés dans l'établissement.
//   closeia://place/<code>                      un lieu (salle, bureau…) : « vous êtes ici »
//   closeia://doc/<spaceId>/<documentId>?name=&kind=pdf|image   ouvre un document
//   closeia://ask?q=<question>&space=<spaceId>  pose une question à l'assistant
//   closeia:equipment:<id>                      un équipement : étapes, preuves, intervention
//   https://…                                   un lien
// Tout autre texte est affiché tel quel.
export type ArPayload =
  | { type: 'place'; code: string }
  | { type: 'document'; spaceId: string; documentId: string; name: string; kind: 'pdf' | 'image' }
  | { type: 'ask'; question: string; spaceId: string | null }
  | { type: 'equipment'; equipmentId: string }
  | { type: 'link'; url: string }
  | { type: 'text'; text: string };

const SCHEME = 'closeia://';

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

function parseQuery(query: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of query.split('&')) {
    if (!part) continue;
    const [key, ...rest] = part.split('=');
    result[safeDecode(key)] = safeDecode(rest.join('='));
  }
  return result;
}

export function parseArPayload(raw: string): ArPayload {
  const value = (raw ?? '').trim();
  const equipmentId = parseEquipmentCode(value);
  if (equipmentId) return { type: 'equipment', equipmentId };
  if (value.toLowerCase().startsWith(SCHEME)) {
    const body = value.slice(SCHEME.length);
    const [path, query = ''] = body.split('?');
    const segments = path.split('/').filter(Boolean).map(safeDecode);
    const params = parseQuery(query);
    const [kind, first, second] = segments;
    if (kind === 'place' && first) return { type: 'place', code: first };
    if (kind === 'doc' && first && second) {
      return {
        type: 'document',
        spaceId: first,
        documentId: second,
        name: params.name || 'Document',
        kind: params.kind === 'image' ? 'image' : 'pdf',
      };
    }
    if (kind === 'ask' && params.q?.trim()) {
      return { type: 'ask', question: params.q.trim().slice(0, 500), spaceId: params.space || null };
    }
    return { type: 'text', text: value };
  }
  if (/^https?:\/\/\S+$/i.test(value)) return { type: 'link', url: value };
  return { type: 'text', text: value };
}

export function placeQr(code: string): string {
  return `${SCHEME}place/${encodeURIComponent(code)}`;
}
