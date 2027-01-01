import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isOnline } from '@/features/connection/services/connectionStore';
import { getLocalSpace, listLocalSpaces, offlineSpaceIds, saveSpaces } from '@/features/offline/repositories/spaces';
import { removeFiles } from '@/features/offline/services/offlineFiles';
import { quietly } from '@/features/offline/services/network';
import { groupNames } from '@/shared/utils/groupNames';
import axios from 'axios';
import { createSpacesError, type Space } from '../models/space.type';

// Données simulées : chargées en développement seulement, jamais dans l'application publiée.
// Elles vivent dans ../mocks et ne servent que si EXPO_PUBLIC_API_URL n'est pas renseignée.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock: typeof import('../mocks/spaceMock') | null = __DEV__ ? require('../mocks/spaceMock') : null;

// ---------- Conversion de la réponse du serveur ----------
// Seul endroit à adapter quand le contrat de l'API sera définitif.
function mapApiSpace(raw: Record<string, unknown>): Space {
  return {
    id: String(raw.id),
    name: typeof raw.name === 'string' ? raw.name : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    language: raw.language === 'en' ? 'en' : 'fr',
    // Le serveur envoie « privacy » : PRIVATE, SCHOOL ou GROUPS (espace d'école réservé à des groupes).
    visibility: raw.privacy === 'PRIVATE' ? 'private' : raw.privacy === 'GROUPS' ? 'groups' : 'school',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date(0).toISOString(),
    documentCount: typeof raw.documentCount === 'number' ? raw.documentCount : null,
    processingCount: typeof raw.processingCount === 'number' ? raw.processingCount : null,
    groups: groupNames(raw.groups),
  };
}

function toSpacesError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (!error.response) return createSpacesError('network'); // coupure ou délai dépassé
    if (error.response.status === 401 || error.response.status === 403) {
      return createSpacesError('forbidden');
    }
  }
  return createSpacesError('unknown');
}

// ---------- Fonctions utilisées par l'application ----------

// Les espaces de l'école de l'utilisateur. L'école n'est jamais envoyée par le mobile :
// le serveur la déduit du jeton de session et ne renvoie que les espaces autorisés.
// Réseau d'abord ; sans réseau (ou si le serveur ne répond pas), la copie gardée sur le téléphone.
export async function listSpaces(): Promise<Space[]> {
  if (!isApiConfigured) {
    if (!mock) throw createSpacesError('unknown');
    return mock.listSpacesMock();
  }

  if (!isOnline()) {
    const local = await listLocalSpaces();
    if (local.length > 0) return local;
  }

  try {
    const { data } = await httpClient.get<Record<string, unknown>[]>('/spaces');
    const spaces = data.map(mapApiSpace);
    const saved = await quietly(saveSpaces(spaces));
    if (saved) removeFiles(saved.removedFileUris);
    const offline = new Set((await quietly(offlineSpaceIds())) ?? []);
    return spaces.map((space) => ({ ...space, availableOffline: offline.has(space.id) }));
  } catch (error) {
    const failure = toSpacesError(error);
    if (failure.kind === 'network') {
      const local = await listLocalSpaces();
      if (local.length > 0) return local;
    }
    throw failure;
  }
}

// Renvoie null si l'espace n'existe pas ou n'est pas accessible à cet utilisateur.
export async function getSpace(spaceId: string): Promise<Space | null> {
  if (!isApiConfigured) {
    if (!mock) throw createSpacesError('unknown');
    return mock.getSpaceMock(spaceId);
  }
  // Le serveur n'a pas de route « un seul espace » : on le cherche dans la liste autorisée
  // (ou, sans réseau, dans la copie locale).
  try {
    const spaces = await listSpaces();
    return spaces.find((space) => space.id === spaceId) ?? null;
  } catch (error) {
    const local = await getLocalSpace(spaceId);
    if (local) return local;
    throw error;
  }
}
