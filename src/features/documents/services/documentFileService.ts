import { apiBaseUrl, getAccessToken, httpClient, isApiConfigured } from '@/shared/api/httpClient';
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

// Quand le téléchargement échoue, on demande au serveur POURQUOI (requête sans corps) :
// la bibliothèque de fichiers ne donne pas toujours le code HTTP de façon fiable.
async function explainFailure(request: DocumentFileRequest): Promise<DocumentFileErrorKind> {
  try {
    await httpClient.head(downloadPath(request), { timeout: 8_000 });
    return 'unknown';
  } catch (error) {
    if (!axios.isAxiosError(error)) return 'unknown';
    if (!error.response) return 'network';
    const status = error.response.status;
    if (status === 401 || status === 403) return 'forbidden';
    if (status === 404) return 'not_found';
    if (status === 413) return 'too_large';
    return 'unknown';
  }
}

// Renvoie le fichier du document : celui déjà gardé sur le téléphone, sinon on le télécharge.
// Un fichier déjà présent reste lisible sans réseau.
export async function getDocumentFile(
  request: DocumentFileRequest,
  options: DocumentFileOptions = {},
): Promise<DocumentFileResult> {
  const target = cachedFileFor(request);
  if (isUsable(target)) return { uri: target.uri, fromCache: true };

  if (!isApiConfigured || !apiBaseUrl) {
    if (mock) return mock.getMockDocumentFile(request, target, options.onProgress);
    throw createDocumentFileError('unknown');
  }

  // On télécharge sous un nom provisoire, puis on le renomme : un téléchargement coupé
  // ne laisse jamais un fichier à moitié écrit qui passerait pour complet.
  const partial = new File(target.parentDirectory, `${target.name}.part`);
  removeQuietly(partial);

  const token = getAccessToken();
  try {
    await File.downloadFileAsync(`${apiBaseUrl}${downloadPath(request)}`, partial, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      idempotent: true,
      signal: options.signal,
      onProgress: ({ bytesWritten, totalBytes }) =>
        options.onProgress?.(totalBytes > 0 ? Math.min(1, bytesWritten / totalBytes) : null),
    });
    if ((partial.size ?? 0) === 0) throw new Error('EMPTY_FILE');
    removeQuietly(target);
    await partial.move(target);
    return { uri: target.uri, fromCache: false };
  } catch (error) {
    removeQuietly(partial);
    if (options.signal?.aborted) throw error;
    throw createDocumentFileError(await explainFailure(request));
  }
}


export function clearDocumentCache(): void {
  try {
    const directory = new Directory(Paths.cache, CACHE_FOLDER);
    if (directory.exists) directory.delete();
  } catch {
    // Rien à faire : le système vide aussi ce dossier quand il manque de place.
  }
}