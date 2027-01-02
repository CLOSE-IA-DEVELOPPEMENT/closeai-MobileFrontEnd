import * as SecureStore from 'expo-secure-store';

// Recherches récentes, stockées localement (SecureStore) : cinq au maximum, la plus récente en premier.
const KEY = 'search.recent';
const MAX = 5;

export async function loadRecentSearches(): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export async function saveRecentSearch(query: string): Promise<string[]> {
  const term = query.trim();
  const current = await loadRecentSearches();
  const next = [term, ...current.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, MAX);
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(next));
  } catch {
    // Non bloquant : la liste reste affichée pour la session en cours.
  }
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch {
    // Rien à effacer si le stockage est indisponible.
  }
}
