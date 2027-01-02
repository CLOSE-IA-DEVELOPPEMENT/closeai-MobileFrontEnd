import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isOnline } from '@/features/connection/services/connectionStore';
import { listLocalDocuments, saveDocuments } from '@/features/offline/repositories/documents';
import { quietly } from '@/features/offline/services/network';
import { removeFiles } from '@/features/offline/services/offlineFiles';
import { groupNames } from '@/shared/utils/groupNames';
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
    version: versionOf(raw),
    groups: groupNames(raw.groups),
    author: typeof raw.author === 'string' && raw.author.trim() ? raw.author.trim() : null,
    documentDate: typeof raw.documentDate === 'string' && raw.documentDate ? raw.documentDate : null,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag: unknown): tag is string => typeof tag === 'string' && tag.trim() !== '').slice(0, 8) : [],
  };
}

// Le serveur peut nommer la version courante de plusieurs façons : on prend la première présente.
function versionOf(raw: any): string | null {
  const value = raw.version ?? raw.currentVersion ?? raw.latestVersion;
  return value === undefined || value === null || value === '' ? null : String(value);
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

  // Sans réseau : la liste gardée sur le téléphone (si l'espace a déjà été ouvert ou synchronisé).
  if (!isOnline()) {
    const local = await listLocalDocuments(spaceId);
    if (local.length > 0) return local;
  }

  try {
    const { data } = await httpClient.get<unknown[]>(`/spaces/${spaceId}/sources`);
    const documents = data.map((raw) => mapApiDocument(raw, spaceId));
    const saved = await quietly(saveDocuments(spaceId, documents));
    if (saved) removeFiles(saved.removedFileUris);
    // On indique quels documents sont lisibles sans réseau.
    const local = (await quietly(listLocalDocuments(spaceId))) ?? [];
    const offline = new Set(local.filter((doc) => doc.availableOffline).map((doc) => doc.id));
    return documents.map((doc) => ({ ...doc, availableOffline: offline.has(doc.id) }));
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (!error.response) {
        const local = await listLocalDocuments(spaceId);
        if (local.length > 0) return local;
        throw createDocumentsError('network');
      }
      if (error.response.status === 401 || error.response.status === 403) {
        throw createDocumentsError('forbidden');
      }
    }
    throw createDocumentsError('unknown');
  }
}

export async function getDocumentDownloadUrl(
  spaceId: string,
  sourceId: string,
  version?: number,
): Promise<{ url: string; expiresIn: number }> {
  if (!isApiConfigured) throw createDocumentDownloadError('network');

  try {
    const params = version === undefined ? undefined : { version };
    const { data } = await httpClient.get<{ url: string; expiresIn: number }>(
      `/spaces/${encodeURIComponent(spaceId)}/sources/${encodeURIComponent(sourceId)}/download`,
      { params },
    );
    if (!data.url || !Number.isFinite(data.expiresIn) || data.expiresIn <= 0) {
      throw createDocumentDownloadError('unknown');
    }
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (!error.response) throw createDocumentDownloadError('network');
      if (error.response.status === 401 || error.response.status === 403) {
        throw createDocumentDownloadError('forbidden');
      }
      if (error.response.status === 404) {
        throw createDocumentDownloadError('not_found');
      }
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'kind' in error &&
      typeof error.kind === 'string'
    ) {
      throw error;
    }
    throw createDocumentDownloadError('unknown');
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
