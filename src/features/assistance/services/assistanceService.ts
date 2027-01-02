import { getLocale } from '@/i18n';
import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import axios from 'axios';
import {
  createAssistanceError,
  type AssistanceAnswer,
  type Equipment,
  type EquipmentStep,
  type Intervention,
  type InterventionPage,
  type ProofDocument,
} from '../models/assistance.type';

// Données simulées : en développement seulement, si EXPO_PUBLIC_API_URL n'est pas renseignée.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock: typeof import('../mocks/assistanceMock') | null = __DEV__ ? require('../mocks/assistanceMock') : null;

// L'IA cherche dans les documents puis rédige : bien plus long qu'un appel ordinaire.
const ANSWER_TIMEOUT_MS = 120_000;
const UPLOAD_TIMEOUT_MS = 120_000;
const HISTORY_PAGE_SIZE = 20;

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

function mapAnswer(raw: Raw): AssistanceAnswer {
  return {
    hasProof: raw?.status === 'done',
    text: text(raw?.answer),
    sources: list(raw?.references).map((item) => ({
      id: String(item.id),
      marker: Number(item.marker) || 0,
      excerpt: text(item.excerpt),
      document: {
        id: String(item.documentId),
        title: text(item.documentName),
        version: item.version == null ? null : String(item.version),
        mimeType: item.kind === 'image' ? 'image/*' : 'application/pdf',
        page: typeof item.page === 'number' && item.page >= 1 ? item.page : null,
      },
    })),
  };
}

function mapIntervention(raw: Raw): Intervention {
  if (!raw?.id) throw createAssistanceError('unknown');
  return {
    id: String(raw.id),
    equipmentName: text(raw.equipmentName),
    userName: text(raw.user?.fullName) || null,
    confirmedSteps: list(raw.confirmedSteps).map((step) => ({ stepId: String(step.stepId), title: text(step.title) })),
    photos: list(raw.photos).map((photo) => ({ id: String(photo.id), url: text(photo.url) })),
    note: text(raw.note) || null,
    startedAt: text(raw.startedAt),
    completedAt: text(raw.completedAt) || null,
  };
}

function toAssistanceError(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (!error.response) return createAssistanceError('network');
    const { status } = error.response;
    if (status === 401 || status === 403) return createAssistanceError('forbidden');
    if (status === 404) return createAssistanceError('not_found');
    if (status === 409) return createAssistanceError('finished'); // terminée depuis un autre téléphone
    if (status === 429) return createAssistanceError('busy');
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

// Sans question, l'IA explique simplement l'étape.
export function askAssistant(equipmentId: string, stepId: string | null, question: string): Promise<AssistanceAnswer> {
  const body = { language: getLocale() === 'en' ? 'en' : 'fr', ...(stepId ? { stepId } : {}), ...(question ? { question } : {}) };
  return request(
    async () =>
      mapAnswer((await httpClient.post(`/equipments/${equipmentId}/assist`, body, { timeout: ANSWER_TIMEOUT_MS })).data),
    (data) => data.askAssistantMock(question),
  );
}

// Le serveur reprend l'intervention en cours sur cet équipement s'il y en a une.
export function startIntervention(equipmentId: string): Promise<Intervention> {
  return request(
    async () => mapIntervention((await httpClient.post(`/equipments/${equipmentId}/interventions`)).data),
    (data) => data.startInterventionMock(),
  );
}

export function confirmStep(interventionId: string, stepId: string): Promise<Intervention> {
  return request(
    async () => mapIntervention((await httpClient.post(`/interventions/${interventionId}/steps/${stepId}/confirm`)).data),
    (data) => data.confirmStepMock(stepId),
  );
}

export function addPhoto(interventionId: string, uri: string, stepId: string | null): Promise<Intervention> {
  return request(
    async () => {
      const form = new FormData();
      if (stepId) form.append('stepId', stepId);
      form.append('file', { uri, name: 'intervention.png', type: 'image/png' } as unknown as Blob);
      const { data } = await httpClient.post(`/interventions/${interventionId}/photos`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: UPLOAD_TIMEOUT_MS,
      });
      return mapIntervention(data);
    },
    (data) => data.addPhotoMock(uri),
  );
}

export function completeIntervention(interventionId: string, note: string): Promise<Intervention> {
  return request(
    async () =>
      mapIntervention((await httpClient.post(`/interventions/${interventionId}/complete`, note ? { note } : {})).data),
    (data) => data.completeInterventionMock(note),
  );
}

export function listInterventions(page: number): Promise<InterventionPage> {
  return request(
    async () => {
      const { data } = await httpClient.get('/interventions', { params: { page, limit: HISTORY_PAGE_SIZE } });
      return { items: list(data?.items).map(mapIntervention), hasMore: page < (Number(data?.meta?.totalPages) || 1) };
    },
    (data) => data.listInterventionsMock(),
  );
}
