import { mapProfileUser } from '@/features/auth/services/authService';
import type { AuthUser } from '@/features/auth';
import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import axios from 'axios';

const UPLOAD_TIMEOUT_MS = 60_000;
// Largeur envoyée au serveur : nette dans tous les avatars et loin de la limite de 2 Mo.
const PHOTO_SIDE = 640;

export type PhotoSource = 'gallery' | 'camera';
export type PhotoErrorKind = 'network' | 'refused' | 'busy' | 'unknown';
export type PickedPhoto = { kind: 'picked'; uri: string } | { kind: 'cancelled' } | { kind: 'permission_denied' };

export class ProfilePhotoError extends Error {
  constructor(readonly kind: PhotoErrorKind) {
    super(kind);
  }
}

// Seules les photos envoyées depuis Close IA peuvent être retirées ; les autres viennent de Google.
export function isUploadedPhoto(photo: string | null | undefined): boolean {
  return Boolean(photo?.includes('/api/auth/photos/'));
}

export async function pickProfilePhoto(source: PhotoSource): Promise<PickedPhoto> {
  const ImagePicker = await import('expo-image-picker');
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { kind: 'permission_denied' };
  }
  const options = { mediaTypes: ['images' as const], allowsEditing: true, aspect: [1, 1] as [number, number], quality: 0.9 };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({ ...options, cameraType: ImagePicker.CameraType.front })
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return { kind: 'cancelled' };
  return { kind: 'picked', uri: result.assets[0].uri };
}

// Carré centré, réduit et converti en JPEG : les photos HEIC ou très lourdes passent aussi.
async function toSquareJpeg(uri: string): Promise<string> {
  const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const side = Math.min(original.width, original.height);
  const context = ImageManipulator.manipulate(original).crop({
    originX: Math.floor((original.width - side) / 2),
    originY: Math.floor((original.height - side) / 2),
    width: side,
    height: side,
  });
  if (side > PHOTO_SIDE) context.resize({ width: PHOTO_SIDE, height: PHOTO_SIDE });
  const square = await context.renderAsync();
  return (await square.saveAsync({ compress: 0.85, format: SaveFormat.JPEG })).uri;
}

function toPhotoError(error: unknown): ProfilePhotoError {
  if (!axios.isAxiosError(error)) return new ProfilePhotoError('unknown');
  const status = error.response?.status;
  if (!status) return new ProfilePhotoError('network');
  // 400 : image illisible ou bloquée par l'antivirus. 413 : trop lourde.
  if (status === 400 || status === 413) return new ProfilePhotoError('refused');
  if (status === 429 || status >= 500) return new ProfilePhotoError('busy');
  return new ProfilePhotoError('unknown');
}

/** Envoie la nouvelle photo et renvoie le profil à jour. */
export async function uploadProfilePhoto(uri: string): Promise<AuthUser> {
  if (!isApiConfigured) throw new ProfilePhotoError('network');
  let jpeg: string;
  try {
    jpeg = await toSquareJpeg(uri);
  } catch {
    throw new ProfilePhotoError('refused');
  }
  const form = new FormData();
  form.append('photo', { uri: jpeg, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  try {
    const { data } = await httpClient.post('/auth/profile/photo', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: UPLOAD_TIMEOUT_MS,
    });
    return mapProfileUser(data);
  } catch (error) {
    throw toPhotoError(error);
  }
}

export async function removeProfilePhoto(): Promise<AuthUser> {
  if (!isApiConfigured) throw new ProfilePhotoError('network');
  try {
    return mapProfileUser((await httpClient.delete('/auth/profile/photo')).data);
  } catch (error) {
    throw toPhotoError(error);
  }
}
