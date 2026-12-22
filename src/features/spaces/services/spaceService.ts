import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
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
    visibility: raw.privacy === 'PRIVATE' ? 'private' : 'school',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date(0).toISOString(),
    documentCount: typeof raw.documentCount === 'number' ? raw.documentCount : null,
    processingCount: typeof raw.processingCount === 'number' ? raw.processingCount : null,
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
export async function listSpaces(): Promise<Space[]> {
  if (!isApiConfigured) {
    if (!mock) throw createSpacesError('unknown');
    return mock.listSpacesMock();
  }

  try {
    const { data } = await httpClient.get<Record<string, unknown>[]>('/spaces');
    return data.map(mapApiSpace);
  } catch (error) {
    throw toSpacesError(error);
  }
}

// Renvoie null si l'espace n'existe pas ou n'est pas accessible à cet utilisateur.
export async function getSpace(spaceId: string): Promise<Space | null> {
  if (!isApiConfigured) {
    if (!mock) throw createSpacesError('unknown');
    return mock.getSpaceMock(spaceId);
  }

  // Le serveur n'a pas de route « un seul espace » : on le cherche dans la liste autorisée.
  try {
    const { data } = await httpClient.get<Record<string, unknown>[]>('/spaces');
    const found = data.find((raw) => String(raw.id) === spaceId);
    return found ? mapApiSpace(found) : null;
  } catch (error) {
    throw toSpacesError(error);
  }
}