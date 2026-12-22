// Faux sélecteur de fichier : renvoie un fichier fictif sans ouvrir le téléphone.
// Chargé en développement seulement (voir filePickerService.ts).
// Réglage dans le .env : EXPO_PUBLIC_MOCK_PICKER = ok | too_large | bad_format
import type { ImportSource } from '../models/import.types';
import type { PickResult } from '../services/filePickerService';

const MOCK_PICKER = process.env.EXPO_PUBLIC_MOCK_PICKER;
const MB = 1024 * 1024;

export function isPickerMocked(): boolean {
  return Boolean(MOCK_PICKER);
}

export function mockPick(source: ImportSource): PickResult {
  if (MOCK_PICKER === 'too_large') {
    return { kind: 'picked', file: { uri: '', name: 'Manuel_complet_scan.pdf', mimeType: 'application/pdf', sizeBytes: 45 * MB } };
  }
  if (MOCK_PICKER === 'bad_format') {
    return { kind: 'picked', file: { uri: '', name: 'Presentation.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', sizeBytes: 2 * MB } };
  }
  if (source === 'file') {
    return { kind: 'picked', file: { uri: '', name: 'Cours_mathematiques_chapitre_3_scan.pdf', mimeType: 'application/pdf', sizeBytes: Math.round(17.8 * MB) } };
  }
  return { kind: 'picked', file: { uri: '', name: 'Photo_tableau.jpg', mimeType: 'image/jpeg', sizeBytes: Math.round(3.2 * MB) } };
}
