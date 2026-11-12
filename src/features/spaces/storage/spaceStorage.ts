import * as SecureStore from 'expo-secure-store';
import { PROCESSING_STATUSES } from '../constants';
import type { Space, SpaceDocument } from '../types';

// SecureStore n'expose pas la liste de ses clés : on tient donc des index explicites.
// Chaque enregistrement est une petite valeur JSON séparée, pour rester loin de la
// taille maximale historique d'une valeur (≈ 2 Ko).
// Clés autorisées : lettres, chiffres, « . », « - » et « _ ».
const SPACE_INDEX_KEY = 'spaces.index';
const spaceKey = (spaceId: string) => `space.${spaceId}`;
const spaceDocumentsIndexKey = (spaceId: string) => `space.${spaceId}.documents`;
const documentKey = (documentId: string) => `document.${documentId}`;

// Identifiants courts et alphanumériques (12 caractères) : un index de 100 entrées reste petit.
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

export async function listDocuments(spaceId: string): Promise<SpaceDocument[]> {
  const ids = await readJson<string[]>(spaceDocumentsIndexKey(spaceId), []);
  const documents = await Promise.all(
    ids.map((id) => readJson<SpaceDocument | null>(documentKey(id), null)),
  );
  return documents
    .filter((doc): doc is SpaceDocument => doc !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveDocument(document: SpaceDocument): Promise<void> {
  await writeJson(documentKey(document.id), document);
  const ids = await readJson<string[]>(spaceDocumentsIndexKey(document.spaceId), []);
  if (!ids.includes(document.id)) {
    await writeJson(spaceDocumentsIndexKey(document.spaceId), [...ids, document.id]);
  }
}

// Recalcule les compteurs affichés sur la liste des espaces.
export async function refreshSpaceCounts(spaceId: string): Promise<void> {
  const space = await getSpace(spaceId);
  if (!space) return;
  const documents = await listDocuments(spaceId);
  const processingCount = documents.filter((doc) =>
    PROCESSING_STATUSES.includes(doc.status),
  ).length;
  await writeJson(spaceKey(spaceId), {
    ...space,
    documentCount: documents.length,
    processingCount,
  });
}
