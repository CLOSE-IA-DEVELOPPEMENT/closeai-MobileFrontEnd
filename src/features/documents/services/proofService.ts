import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { Directory, File, Paths } from 'expo-file-system';
import type { ProofImage, ProofRequest } from '../models/proof.types';
import { proofFileName } from '../utils/proofKey';

const FOLDER = 'closeia-proofs';

export type ProofError = Error & { kind: 'network' | 'unavailable' };
const fail = (kind: ProofError['kind']): ProofError => Object.assign(new Error(kind), { kind });

function folder(): Directory {
  const directory = new Directory(Paths.cache, FOLDER);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

// Les infos de la preuve (nombre de zones, page…) sont gardées à côté de l'image : relire une preuve
// déjà ouverte fonctionne sans réseau.
function metaFile(image: File): File {
  return new File(image.parentDirectory, `${image.name}.json`);
}

function readCached(image: File): ProofImage | null {
  try {
    const meta = metaFile(image);
    if (!image.exists || (image.size ?? 0) === 0 || !meta.exists) return null;
    const parsed = JSON.parse(meta.textSync()) as Omit<ProofImage, 'uri'>;
    return { ...parsed, uri: image.uri };
  } catch {
    return null;
  }
}

function headerNumber(headers: Record<string, unknown>, name: string, fallback: number): number {
  const value = Number(headers[name]);
  return Number.isFinite(value) ? value : fallback;
}

// Demande au serveur la page citée avec le passage entouré. Le résultat est gardé sur le téléphone.
export async function fetchProof(request: ProofRequest, signal?: AbortSignal): Promise<ProofImage> {
  const file = new File(folder(), proofFileName(request));
  const cached = readCached(file);
  if (cached) return cached;
  if (!isApiConfigured) throw fail('unavailable');

  const version = request.version && /^\d+$/.test(request.version) ? Number(request.version) : undefined;
  try {
    const response = await httpClient.get<ArrayBuffer>(
      `/spaces/${encodeURIComponent(request.spaceId)}/sources/${encodeURIComponent(request.documentId)}/locate`,
      {
        params: { page: request.page ?? 1, q: request.excerpt.slice(0, 1500), version },
        responseType: 'arraybuffer',
        timeout: 45_000,
        signal,
      },
    );
    const bytes = new Uint8Array(response.data);
    if (bytes.length === 0) throw fail('unavailable');
    const headers = response.headers as Record<string, unknown>;
    const meta = {
      count: headerNumber(headers, 'x-highlight-count', 0),
      page: headerNumber(headers, 'x-page', request.page ?? 1),
      pageCount: headerNumber(headers, 'x-page-count', 1),
      focusY: headerNumber(headers, 'x-highlight-y', 0),
    };
    if (file.exists) file.delete();
    file.create({ intermediates: true });
    file.write(bytes);
    const metaTarget = metaFile(file);
    if (metaTarget.exists) metaTarget.delete();
    metaTarget.create();
    metaTarget.write(JSON.stringify(meta));
    return { ...meta, uri: file.uri };
  } catch (error) {
    if (signal?.aborted) throw error;
    if (typeof error === 'object' && error !== null && 'kind' in error) throw error;
    const status = (error as { response?: { status?: number } }).response?.status;
    throw fail(status ? 'unavailable' : 'network');
  }
}

export function clearProofCache(): void {
  try {
    const directory = new Directory(Paths.cache, FOLDER);
    if (directory.exists) directory.delete();
  } catch {
    // Le système vide aussi ce dossier quand il manque de place.
  }
}
