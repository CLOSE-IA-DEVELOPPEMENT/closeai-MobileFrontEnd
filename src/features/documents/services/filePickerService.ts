import type { ImagePickerAsset } from 'expo-image-picker';
import { guessMimeType, normalizeMimeType } from '../config/importRules';
import type { ImportSource, PickedFile } from '../models/import.types';

export type PickResult =
  | { kind: 'picked'; file: PickedFile }
  | { kind: 'cancelled' }
  | { kind: 'permission_denied' };

// Faux sélecteur (développement seulement) : voir ../mocks/pickerMock.ts.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mock: typeof import('../mocks/pickerMock') | null = __DEV__ ? require('../mocks/pickerMock') : null;

export async function pickFile(source: ImportSource): Promise<PickResult> {
  if (mock?.isPickerMocked()) return mock.mockPick(source);
  if (source === 'file') return pickDocument();
  if (source === 'gallery') return pickFromGallery();
  return takePhoto();
}

async function pickDocument(): Promise<PickResult> {
  // Import à la demande : l'écran s'ouvre même si le module natif n'est pas
  // encore dans l'application installée (erreur attrapée par le ViewModel).
  const DocumentPicker = await import('expo-document-picker');
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return { kind: 'cancelled' };

  const asset = result.assets[0];
  return {
    kind: 'picked',
    file: {
      uri: asset.uri,
      name: asset.name,
      mimeType: normalizeMimeType(asset.mimeType ?? guessMimeType(asset.name) ?? 'application/octet-stream'),
      sizeBytes: asset.size ?? null,
    },
  };
}

function fromImageAsset(asset: ImagePickerAsset): PickedFile {
  const name = asset.fileName ?? asset.uri.split('/').pop() ?? 'photo.jpg';
  return {
    uri: asset.uri,
    name,
    mimeType: normalizeMimeType(asset.mimeType ?? guessMimeType(name) ?? 'image/jpeg'),
    sizeBytes: asset.fileSize ?? null,
  };
}

async function pickFromGallery(): Promise<PickResult> {
  const ImagePicker = await import('expo-image-picker');
  // Le sélecteur de photos du système ne demande aucune autorisation.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    quality: 1, // pas de recompression : la lecture du texte (OCR) en dépend
  });
  if (result.canceled) return { kind: 'cancelled' };
  return { kind: 'picked', file: fromImageAsset(result.assets[0]) };
}

async function takePhoto(): Promise<PickResult> {
  const ImagePicker = await import('expo-image-picker');
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return { kind: 'permission_denied' };

  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 });
  if (result.canceled) return { kind: 'cancelled' };
  return { kind: 'picked', file: fromImageAsset(result.assets[0]) };
}