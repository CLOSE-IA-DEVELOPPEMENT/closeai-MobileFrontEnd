// Données simulées des espaces. Chargé en développement seulement (voir spaceService.ts).
import { createSpacesError, type Space, type SpacesErrorKind } from '../models/space.type';

// Réglages de simulation : à mettre dans le .env en développement.
const MOCK_ERROR = process.env.EXPO_PUBLIC_MOCK_SPACES_ERROR as SpacesErrorKind | undefined;
const MOCK_EMPTY = process.env.EXPO_PUBLIC_MOCK_SPACES_EMPTY === 'true';
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_SPACES: Space[] = [
  { id: 'space-1', name: 'Règlement intérieur', description: '', language: 'fr', visibility: 'school', createdAt: '2026-11-02T09:00:00Z', documentCount: 3, processingCount: 0 },
  { id: 'space-2', name: 'Mathématiques 4ème année', description: '', language: 'fr', visibility: 'groups', groups: ['L3 Informatique'], createdAt: '2026-11-05T10:30:00Z', documentCount: 12, processingCount: 2 },
  { id: 'space-3', name: 'Procédures d’atelier', description: '', language: 'fr', visibility: 'school', createdAt: '2026-11-09T14:00:00Z', documentCount: 5, processingCount: 0 },
  { id: 'space-4', name: 'English for engineers', description: '', language: 'en', visibility: 'private', createdAt: '2026-11-12T08:15:00Z', documentCount: 0, processingCount: 0 },
];

export async function listSpacesMock(): Promise<Space[]> {
  await wait(900);
  if (MOCK_ERROR) throw createSpacesError(MOCK_ERROR);
  return MOCK_EMPTY ? [] : MOCK_SPACES;
}

export async function getSpaceMock(spaceId: string): Promise<Space | null> {
  await wait(300);
  if (MOCK_ERROR) throw createSpacesError(MOCK_ERROR);
  return MOCK_EMPTY ? null : (MOCK_SPACES.find((space) => space.id === spaceId) ?? null);
}
