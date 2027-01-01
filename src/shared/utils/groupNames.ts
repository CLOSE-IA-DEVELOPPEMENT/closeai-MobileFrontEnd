// Le serveur envoie « groups: [{ id, name }] » : on garde les noms, sans vide ni doublon.
export function groupNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const names = value.map((group) => {
    const name: unknown = (group as { name?: unknown } | null)?.name;
    return typeof name === 'string' ? name.trim() : '';
  });
  return [...new Set(names)].filter(Boolean);
}

// Relit une liste de noms enregistrée sur le téléphone.
export function parseGroupNames(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string') : [];
  } catch {
    return [];
  }
}
