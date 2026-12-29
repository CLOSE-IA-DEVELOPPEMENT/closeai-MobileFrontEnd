import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import axios from 'axios';
import {
  createAssistanceError,
  type Equipment,
  type EquipmentStep,
  type ProofDocument,
} from '../models/assistance.type';

// Données simulées : en développement seulement, si EXPO_PUBLIC_API_URL n'est pas renseignée.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock: typeof import('../mocks/assistanceMock') | null = __DEV__ ? require('../mocks/assistanceMock') : null;

type Raw = Record<string, any>;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const list = (value: unknown): Raw[] => (Array.isArray(value) ? value : []);

function mapProof(raw: Raw | null | undefined): ProofDocument | null {
  if (!raw?.id) return null;
  return {
    id: String(raw.id),
    title: text(raw.title),
    version: raw.version == null ? null : String(raw.version),
    mimeType: text(raw.mimeType),
    page: typeof raw.page === 'number' && raw.page >= 1 ? raw.page : null,
  };
}

const mapStep = (raw: Raw): EquipmentStep => ({
  id: String(raw.id),
  title: text(raw.title),
  instruction: text(raw.instruction),
  warning: text(raw.warning) || null,
  proof: mapProof(raw.proof),
});

function mapEquipment(raw: Raw): Equipment {
  if (!raw?.id) throw createAssistanceError('unknown');
  return {
    id: String(raw.id),
    spaceId: String(raw.spaceId),
    name: text(raw.name),
    description: text(raw.description),
    location: text(raw.location),
    steps: list(raw.steps).map(mapStep),
  };
}

function toAssistanceError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (!error.response) return createAssistanceError('network');
    const { status } = error.response;
    if (status === 401 || status === 403) return createAssistanceError('forbidden');
    if (status === 404) return createAssistanceError('not_found');
  }
  return createAssistanceError('unknown');
}

// Appelle le serveur, ou les données simulées sans serveur configuré.
async function request<T>(call: () => Promise<T>, simulate: (data: NonNullable<typeof mock>) => Promise<T>) {
  if (!isApiConfigured) {
    if (!mock) throw createAssistanceError('unknown');
    return simulate(mock);
  }
  try {
    return await call();
  } catch (error) {
    throw toAssistanceError(error);
  }
}

export function listEquipments(spaceId: string): Promise<Equipment[]> {
  return request(
    async () => list((await httpClient.get(`/spaces/${spaceId}/equipments`)).data).map(mapEquipment),
    (data) => data.listEquipmentsMock(spaceId),
  );
}

export function getEquipment(equipmentId: string): Promise<Equipment> {
  return request(
    async () => mapEquipment((await httpClient.get(`/equipments/${equipmentId}`)).data),
    (data) => data.getEquipmentMock(equipmentId),
  );
}
