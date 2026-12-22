// Données simulées des documents et de l'envoi. Chargé en développement seulement
// (voir documentService.ts).
import { createDocumentsError, type DocumentItem, type DocumentStatus, type DocumentsErrorKind } from '../models/document.type';
import { createUploadError, type ImportErrorKind, type PickedFile } from '../models/import.types';
import type { UploadOptions } from '../services/documentService';

// Réglages de simulation : à mettre dans le .env en développement.
const MOCK_LIST_ERROR = process.env.EXPO_PUBLIC_MOCK_DOCUMENTS_ERROR as DocumentsErrorKind | undefined;
const MOCK_EMPTY = process.env.EXPO_PUBLIC_MOCK_DOCUMENTS_EMPTY === 'true';
const MOCK_UPLOAD_ERROR = process.env.EXPO_PUBLIC_MOCK_UPLOAD_ERROR as ImportErrorKind | undefined;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();

const STEPS: DocumentStatus[] = ['pending', 'ocr', 'segmenting', 'indexing', 'available'];
const STEP_MS = 5000;
const STARTED_AT = Date.now();

// Un document avance d'une étape toutes les 5 secondes depuis sa création.
function statusFromAge(createdAtMs: number): DocumentStatus {
  const step = Math.floor((Date.now() - createdAtMs) / STEP_MS);
  return STEPS[Math.min(Math.max(step, 0), STEPS.length - 1)];
}

// Documents « importés » pendant la session : gardés en mémoire seulement.
const mockUploads: DocumentItem[] = [];

function buildMockDocuments(spaceId: string): DocumentItem[] {
  return [
    { id: 'doc-1', spaceId, name: 'Reglement_interieur_2026.pdf', mimeType: 'application/pdf', sizeBytes: 2_450_000, status: 'available', createdAt: minutesAgo(1440) },
    { id: 'doc-2', spaceId, name: 'Cours_mathematiques_chapitre_3_scan.pdf', mimeType: 'application/pdf', sizeBytes: 18_700_000, status: 'indexing', createdAt: minutesAgo(30) },
    { id: 'doc-3', spaceId, name: 'Photo_tableau.jpg', mimeType: 'image/jpeg', sizeBytes: 3_200_000, status: 'ocr', createdAt: minutesAgo(10) },
    { id: 'doc-4', spaceId, name: 'Notice_machine_atelier.pdf', mimeType: 'application/pdf', sizeBytes: 640_000, status: 'error', createdAt: minutesAgo(120) },
    { id: 'doc-live', spaceId, name: 'Nouveau_document.pdf', mimeType: 'application/pdf', sizeBytes: 980_000, status: statusFromAge(STARTED_AT), createdAt: new Date(STARTED_AT).toISOString() },
  ];
}

export async function listDocumentsMock(spaceId: string): Promise<DocumentItem[]> {
  await wait(400);
  if (MOCK_LIST_ERROR) throw createDocumentsError(MOCK_LIST_ERROR);
  const uploads = mockUploads
    .filter((doc) => doc.spaceId === spaceId)
    .map((doc) => ({ ...doc, status: statusFromAge(new Date(doc.createdAt).getTime()) }));
  return [...uploads, ...(MOCK_EMPTY ? [] : buildMockDocuments(spaceId))];
}

export async function uploadDocumentMock(
  spaceId: string,
  file: PickedFile,
  { onProgress, signal }: UploadOptions,
): Promise<void> {
  if (MOCK_UPLOAD_ERROR) {
    await wait(600);
    throw createUploadError(MOCK_UPLOAD_ERROR);
  }
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    if (signal?.aborted) throw createUploadError('cancelled');
    await wait(150);
    onProgress?.(i / steps);
  }
  mockUploads.unshift({
    id: `upload-${Date.now()}`,
    spaceId,
    name: file.name,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes ?? 0,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
}
