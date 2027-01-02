import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { isOnline } from '@/features/connection/services/connectionStore';
import { getLocalReference, saveReferences } from '@/features/offline/repositories/references';
import { quietly } from '@/features/offline/services/network';
import axios from 'axios';
import { createReferencesError, isReferencesError, type Reference } from '../models/reference.type';


const mock: typeof import('../mocks/referenceMock') | null = __DEV__ ? require('../mocks/referenceMock') : null;


function mapApiReference(raw: unknown): Reference {
  if (typeof raw !== 'object' || raw === null) throw createReferencesError('unknown');
  const data = raw as Record<string, unknown>;
  if (data.id == null || data.documentId == null) throw createReferencesError('unknown');

  const page = typeof data.page === 'number' && Number.isFinite(data.page) && data.page >= 1 ? Math.floor(data.page) : null;
  return {
    id: String(data.id),
    marker: typeof data.marker === 'number' ? data.marker : 0,
    documentId: String(data.documentId),
    spaceId: data.spaceId == null ? '' : String(data.spaceId),
    documentName: typeof data.documentName === 'string' ? data.documentName : '',
    version: data.version == null ? '' : String(data.version),
    kind: data.kind === 'image' ? 'image' : 'pdf',
    page: data.kind === 'image' ? null : page,
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
  };
}

function toReferencesError(error: unknown) {
  if (isReferencesError(error)) return error;
  if (axios.isAxiosError(error)) {
    if (!error.response) return createReferencesError('network'); // coupure ou délai dépassé
    const { status } = error.response;
    if (status === 401 || status === 403) return createReferencesError('forbidden'); // droit retiré
    if (status === 404) return createReferencesError('not_found'); // document supprimé
  }
  return createReferencesError('unknown');
}


// Réseau d'abord ; sans réseau, l'extrait déjà synchronisé.
export async function getReference(referenceId: string): Promise<Reference> {
  if (!isApiConfigured) {
    if (!mock) throw createReferencesError('unknown');
    return mock.getReferenceMock(referenceId);
  }

  const cached = isOnline() ? null : await getLocalReference(referenceId);
  if (cached) return cached;

  try {
    const { data } = await httpClient.get<unknown>(`/references/${encodeURIComponent(referenceId)}`);
    const reference = mapApiReference(data);
    await quietly(saveReferences([reference]));
    return reference;
  } catch (error) {
    const failure = toReferencesError(error);
    if (failure.kind === 'network') {
      const fallback = await getLocalReference(referenceId);
      if (fallback) return fallback;
    }
    throw failure;
  }
}
