import axios from 'axios';
import { Linking, Platform } from 'react-native';
import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import { DEMO_PLACES } from '../data/demoCampus';
import { sceneViewerIntent, type Model3D } from '../data/models3d';
import type { ArPlace, ScanResult } from '../models/ar.types';

export type ScanError = 'offline' | 'network' | 'server' | 'unknown';
export class ArScanError extends Error {
  constructor(public readonly kind: ScanError) {
    super(kind);
  }
}

const SCAN_TIMEOUT_MS = 60_000;

// Envoie la photo au serveur : lecture du texte, résumé, dates et zones à surligner.
export async function analyzeScan(
  uri: string,
  options: { question?: string; language: 'fr' | 'en'; signal?: AbortSignal },
): Promise<ScanResult> {
  if (!isApiConfigured) throw new ArScanError('server');
  const form = new FormData();
  form.append('image', { uri, name: 'scan.jpg', type: 'image/jpeg' } as unknown as Blob);
  form.append('language', options.language);
  if (options.question?.trim()) form.append('question', options.question.trim());
  try {
    const { data } = await httpClient.post<ScanResult>('/ar/analyze', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: SCAN_TIMEOUT_MS,
      signal: options.signal,
    });
    return normalizeScan(data);
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    if (axios.isAxiosError(error)) {
      if (!error.response) throw new ArScanError('network');
      if (error.response.status >= 500) throw new ArScanError('server');
    }
    throw new ArScanError('unknown');
  }
}

function normalizeScan(raw: Partial<ScanResult> | undefined): ScanResult {
  const data = raw ?? {};
  return {
    text: typeof data.text === 'string' ? data.text : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
    keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints.filter((p): p is string => typeof p === 'string') : [],
    dates: Array.isArray(data.dates) ? data.dates.filter((d): d is string => typeof d === 'string') : [],
    answer: typeof data.answer === 'string' && data.answer.trim() ? data.answer : null,
    image: { width: data.image?.width ?? 0, height: data.image?.height ?? 0 },
    highlights: Array.isArray(data.highlights)
      ? data.highlights.filter((h) => h && h.box && typeof h.box.x === 'number' && typeof h.text === 'string')
      : [],
    model: typeof data.model === 'string' ? data.model : 'none',
  };
}

export type PlacesResult = { places: ArPlace[]; demo: boolean };

// Lieux de l'établissement. S'il n'y en a aucun (ou pas de réseau), le campus d'exemple s'affiche.
export async function fetchPlaces(): Promise<PlacesResult> {
  if (!isApiConfigured) return { places: DEMO_PLACES, demo: true };
  try {
    const { data } = await httpClient.get<unknown[]>('/ar/places', { timeout: 10_000 });
    const places = (Array.isArray(data) ? data : [])
      .map((raw): ArPlace | null => {
        const item = raw as Record<string, unknown>;
        if (typeof item.id !== 'string' || typeof item.code !== 'string' || typeof item.name !== 'string') return null;
        return {
          id: item.id,
          code: item.code,
          name: item.name,
          description: typeof item.description === 'string' ? item.description : '',
          x: Number(item.x) || 0,
          y: Number(item.y) || 0,
          floor: Number(item.floor) || 0,
        };
      })
      .filter((place): place is ArPlace => place !== null);
    return places.length > 0 ? { places, demo: false } : { places: DEMO_PLACES, demo: true };
  } catch {
    return { places: DEMO_PLACES, demo: true };
  }
}

export function findPlace(places: ArPlace[], code: string): ArPlace | null {
  const wanted = code.trim().toLowerCase();
  return places.find((place) => place.code.toLowerCase() === wanted) ?? null;
}

// Ouvre l'objet en réalité augmentée (Android : visionneuse Google « Scene Viewer »).
export async function openModelInAr(model: Model3D, title: string): Promise<'opened' | 'unsupported' | 'failed'> {
  if (Platform.OS !== 'android') return 'unsupported';
  try {
    await Linking.openURL(sceneViewerIntent(model.url, title));
    return 'opened';
  } catch {
    return 'failed';
  }
}
