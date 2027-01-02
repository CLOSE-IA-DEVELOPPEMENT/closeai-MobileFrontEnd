// Nom de fichier stable pour une preuve : document, version, page et extrait.
export function hashText(value: string): string {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) hash = ((hash << 5) + hash + value.charCodeAt(index)) >>> 0;
  return hash.toString(36);
}

const safe = (value: string) => value.replace(/[^A-Za-z0-9_-]/g, '_');

export function proofFileName(params: { documentId: string; version: string | null; page: number | null; excerpt: string }): string {
  const excerpt = params.excerpt.replace(/\s+/g, ' ').trim();
  return `${safe(params.documentId)}__${safe(params.version ?? 'v0')}__p${params.page ?? 1}__${hashText(excerpt)}.png`;
}
