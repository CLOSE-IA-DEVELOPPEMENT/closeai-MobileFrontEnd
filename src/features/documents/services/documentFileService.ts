import { apiBaseUrl, httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isOnline } from '@/features/connection/services/connectionStore';
import { getLocalDocument } from '@/features/offline/repositories/documents';
import { fileExists, fileSize, offlineFileFor } from '@/features/offline/services/offlineFiles';
import axios from 'axios';
import { Directory, File, Paths } from 'expo-file-system';
import {
  createDocumentFileError,
  type DocumentFileErrorKind,
  type DocumentFileRequest,
  type DocumentFileResult,
} from '../models/documentFile.types';


const mock: typeof import('../mocks/documentFileMock') | null = __DEV__ ? require('../mocks/documentFileMock') : null;

const CACHE_FOLDER = 'closeia-documents';

export type DocumentFileOptions = {
  // de 0 à 1 ; null quand la taille totale est inconnue
  onProgress?: (ratio: number | null) => void;
  signal?: AbortSignal;
};

const safe = (value: string) => value.replace(/[^A-Za-z0-9_-]/g, '_');

function extensionOf(request: DocumentFileRequest): string {
  if (request.kind === 'pdf') return 'pdf';
  const match = /\.([A-Za-z0-9]{2,5})$/.exec(request.name);
  return match ? match[1].toLowerCase() : 'jpg';
}

function cacheDirectory(): Directory {
  const directory = new Directory(Paths.cache, CACHE_FOLDER);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

// Un fichier par document ET par version : si le document change, l'ancien fichier n'est plus réutilisé.
function cachedFileFor(request: DocumentFileRequest): File {
  const name = `${safe(request.documentId)}__${safe(request.version ?? 'v0')}.${extensionOf(request)}`;
  return new File(cacheDirectory(), name);
}

function isUsable(file: File): boolean {
  return file.exists && (file.size ?? 0) > 0;
}

function removeQuietly(file: File) {
  try {
    if (file.exists) file.delete();
  } catch {
    // Le fichier sera recréé au prochain essai.
  }
}

function downloadPath(request: DocumentFileRequest): string {
  return `/spaces/${encodeURIComponent(request.spaceId)}/sources/${encodeURIComponent(request.documentId)}/download`;
}

function failureFrom(error: unknown): DocumentFileErrorKind {
  if (!axios.isAxiosError(error)) return 'unknown';
  if (!error.response) return 'network';
  const status = error.response.status;
  if (status === 401 || status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 413) return 'too_large';
  return 'unknown';
}

// Le serveur ne renvoie pas le fichier lui-même : il renvoie un lien temporaire { url, expiresIn }.
// Ce lien est signé : on le télécharge SANS l'en-tête Authorization (sinon la signature est refusée).
async function resolveDownloadUrl(request: DocumentFileRequest, signal?: AbortSignal): Promise<string> {
  const version = request.version && /^\d+$/.test(request.version) ? Number(request.version) : undefined;
  const { data } = await httpClient.get<{ url?: string; expiresIn?: number }>(downloadPath(request), {
    params: version === undefined ? undefined : { version },
    signal,
    timeout: 10_000,
  });
  if (!data?.url) throw createDocumentFileError('unknown');
  return data.url;
}

// Copie « hors ligne » : le fichier gardé par la synchronisation, s'il correspond à la version demandée.
async function findOfflineCopy(request: DocumentFileRequest): Promise<string | null> {
  try {
    const local = await getLocalDocument(request.documentId);
    if (!local?.fileUri || !fileExists(local.fileUri)) return null;
    // En ligne, une autre version précise est téléchargée normalement. Hors ligne, on prend ce qu'on a.
    const sameVersion = !request.version || !local.fileVersion || request.version === local.fileVersion;
    return sameVersion || !isOnline() ? local.fileUri : null;
  } catch {
    return null;
  }
}

// Télécharge dans « target » sous un nom provisoire, puis renomme : un téléchargement coupé
// ne laisse jamais un fichier à moitié écrit qui passerait pour complet.
async function downloadTo(request: DocumentFileRequest, target: File, options: DocumentFileOptions): Promise<void> {
  const partial = new File(target.parentDirectory, `${target.name}.part`);
  removeQuietly(partial);
  try {
    const url = await resolveDownloadUrl(request, options.signal);
    await File.downloadFileAsync(url, partial, {
      idempotent: true,
      signal: options.signal,
      onProgress: ({ bytesWritten, totalBytes }) =>
        options.onProgress?.(totalBytes > 0 ? Math.min(1, bytesWritten / totalBytes) : null),
    });
    if ((partial.size ?? 0) === 0) throw new Error('EMPTY_FILE');
    removeQuietly(target);
    await partial.move(target);
  } catch (error) {
    removeQuietly(partial);
    if (options.signal?.aborted) throw error;
    if (typeof error === 'object' && error !== null && 'kind' in error) throw error;
    throw createDocumentFileError(failureFrom(error));
  }
}

// Renvoie le fichier du document : la copie hors ligne, celle déjà gardée sur le téléphone, sinon on le télécharge.
// Un fichier déjà présent reste lisible sans réseau.
export async function getDocumentFile(
  request: DocumentFileRequest,
  options: DocumentFileOptions = {},
): Promise<DocumentFileResult> {
  const offlineCopy = await findOfflineCopy(request);
  if (offlineCopy) return { uri: offlineCopy, fromCache: true };

  const target = cachedFileFor(request);
  if (isUsable(target)) return { uri: target.uri, fromCache: true };

  if (!isApiConfigured || !apiBaseUrl) {
    if (mock) return mock.getMockDocumentFile(request, target, options.onProgress);
    throw createDocumentFileError('unknown');
  }

  await downloadTo(request, target, options);
  return { uri: target.uri, fromCache: false };
}

// Utilisé par la synchronisation : télécharge le document dans le dossier hors ligne (jamais vidé par le système).
export async function downloadDocumentForOffline(
  request: DocumentFileRequest,
  options: DocumentFileOptions = {},
): Promise<{ uri: string; bytes: number }> {
  if (!isApiConfigured || !apiBaseUrl) {
    // Mode simulé (développement) : même résultat que l'ouverture normale.
    const result = await getDocumentFile(request, options);
    return { uri: result.uri, bytes: fileSize(result.uri) };
  }
  const target = offlineFileFor(request.documentId, request.version, extensionOf(request));
  await downloadTo(request, target, options);
  return { uri: target.uri, bytes: target.size ?? 0 };
}

export function clearDocumentCache(): void {
  try {
    const directory = new Directory(Paths.cache, CACHE_FOLDER);
    if (directory.exists) directory.delete();
  } catch {
    // Rien à faire : le système vide aussi ce dossier quand il manque de place.
  }
}