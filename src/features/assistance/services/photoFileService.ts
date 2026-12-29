import { File, Paths } from 'expo-file-system';

// Photo annotée, gardée dans le cache le temps de l'envoi.
export function savePhoto(base64: string): string {
  const file = new File(Paths.cache, `intervention-${Date.now()}.png`);
  file.write(base64, { encoding: 'base64' });
  return file.uri;
}

export function removePhoto(uri: string): void {
  try {
    new File(uri).delete();
  } catch {
    // le système videra le cache
  }
}
