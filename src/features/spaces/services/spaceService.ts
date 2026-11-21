import * as SecureStore from 'expo-secure-store';
import type { Space } from '../models/space.type';

// SecureStore n'expose pas la liste de ses clés : on tient donc un index explicite.
// Chaque espace est une petite valeur JSON séparée (limite historique d'une valeur ≈ 2 Ko).
// Clés autorisées : lettres, chiffres, « . », « - » et « _ ».
// Les documents ne sont plus stockés ici : ils passent par le service de la fonctionnalité documents.
const SPACE_INDEX_KEY = 'spaces.index';
const spaceKey = (spaceId: string) => `space.${spaceId}`;

// Identifiants courts et alphanumériques (12 caractères).
export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await SecureStore.getItemAsync(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  await SecureStore.setItemAsync(key, JSON.stringify(value));
}

export async function getSpace(spaceId: string): Promise<Space | null> {
  return readJson<Space | null>(spaceKey(spaceId), null);
}

export async function listSpaces(): Promise<Space[]> {
  const ids = await readJson<string[]>(SPACE_INDEX_KEY, []);
  const spaces = await Promise.all(ids.map((id) => getSpace(id)));
  return spaces.filter((space): space is Space => space !== null);
}

export async function saveSpace(space: Space): Promise<void> {
  await writeJson(spaceKey(space.id), space);
  const ids = await readJson<string[]>(SPACE_INDEX_KEY, []);
  if (!ids.includes(space.id)) {
    await writeJson(SPACE_INDEX_KEY, [...ids, space.id]);
  }
}
