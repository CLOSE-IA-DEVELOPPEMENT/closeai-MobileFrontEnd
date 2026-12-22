import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import axios from 'axios';
import { createDocumentsError, type DocumentItem, type DocumentStatus } from '../models/document.type';
import { createUploadError, type PickedFile, type UploadError } from '../models/import.types';

const UPLOAD_TIMEOUT_MS = 120_000;

// Données simulées : chargées en développement seulement, jamais dans l'application publiée.
// Elles vivent dans ../mocks et ne servent que si EXPO_PUBLIC_API_URL n'est pas renseignée.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock: typeof import('../mocks/documentMock') | null = __DEV__ ? require('../mocks/documentMock') : null;

const KNOWN_STATUSES: DocumentStatus[] = ['pending', 'ocr', 'segmenting', 'indexing', 'available', 'error'];

export type UploadOptions = {
  onProgress?: (ratio: number) => void; // de 0 à 1
  signal?: AbortSignal;
};

// ---------- Appels au vrai serveur ----------
// Contrat du backend : GET et POST /spaces/:id/sources (voir son Swagger sur /api/docs).
// Statuts du serveur : PENDING, PROCESSING (OCR, découpage, indexation), AVAILABLE, ERROR.
const API_STATUS: Record<string, DocumentStatus> = {
  PENDING: 'pending',
  PROCESSING: 'indexing',
  AVAILABLE: 'available',
  ERROR: 'error',
};

function mapApiStatus(value: string): DocumentStatus {
  const known = API_STATUS[value.toUpperCase()];
  if (known) return known;
  const status = value.toLowerCase() as DocumentStatus;
  if (KNOWN_STATUSES.includes(status)) return status;
  if (__DEV__) console.warn('[documents] statut inconnu :', value);
  return 'pending';
}

function mapApiDocument(raw: any, spaceId: string): DocumentItem {
  return {
    id: String(raw.id),
    spaceId,
    name: String(raw.title ?? raw.originalName ?? raw.name ?? ''),
    mimeType: String(raw.mimeType),
    sizeBytes: Number(raw.sizeBytes ?? 0),
    status: mapApiStatus(String(raw.status)),
    createdAt: String(raw.createdAt),
  };
}

function toUploadError(error: unknown): UploadError {
  if (axios.isCancel(error)) return createUploadError('cancelled');
  if (axios.isAxiosError(error)) {
    if (!error.response) return createUploadError('network'); // coupure ou délai dépassé
    // Le serveur répond 400 avec un message pour un format ou une taille refusés.
    const message = String((error.response.data as { message?: unknown } | undefined)?.message ?? '');
    if (error.response.status === 400) {
      if (/taille maximale/i.test(message)) return createUploadError('file_too_large');
      if (/format non accepté/i.test(message)) return createUploadError('unsupported_format');
    }
    switch (error.response.status) {
      case 401:
      case 403:
        return createUploadError('forbidden');
      case 409:
        return createUploadError('duplicate');
      case 413:
        return createUploadError('file_too_large');
      case 415:
        return createUploadError('unsupported_format');
    }
  }
  return createUploadError('unknown');
}

// ---------- Fonctions utilisées par l'application ----------
export async function listDocuments(spaceId: string): Promise<DocumentItem[]> {
  if (!isApiConfigured) {
    if (!mock) throw createDocumentsError('unknown');
    return mock.listDocumentsMock(spaceId);
  }

  try {
    const { data } = await httpClient.get<unknown[]>(`/spaces/${spaceId}/sources`);
    return data.map((raw) => mapApiDocument(raw, spaceId));
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (!error.response) throw createDocumentsError('network');
      if (error.response.status === 401 || error.response.status === 403) {
        throw createDocumentsError('forbidden');
      }
    }
    throw createDocumentsError('unknown');
  }
}

export async function uploadDocument(
  spaceId: string,
  file: PickedFile,
  options: UploadOptions = {},
): Promise<void> {
  if (!isApiConfigured) {
    if (!mock) throw createUploadError('unknown');
    return mock.uploadDocumentMock(spaceId, file, options);
  }

  const form = new FormData();
  form.append('file', { uri: file.uri, name: file.name, type: file.mimeType } as unknown as Blob);

  try {
    await httpClient.post(`/spaces/${spaceId}/sources`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: UPLOAD_TIMEOUT_MS,
      signal: options.signal,
      onUploadProgress: (event) => {
        if (event.total) options.onProgress?.(event.loaded / event.total);
      },
    });
  } catch (error) {
    throw toUploadError(error);
  }
}