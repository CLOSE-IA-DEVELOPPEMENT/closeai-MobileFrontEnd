import { Directory, File, Paths } from 'expo-file-system';

// Fichiers gardés pour la lecture hors ligne.
// Dossier « document » (et non « cache ») : Android ne le vide pas quand il manque de place.
const FOLDER = 'closeia-offline';

const safe = (value: string) => value.replace(/[^A-Za-z0-9_-]/g, '_');

export function offlineDirectory(): Directory {
  const directory = new Directory(Paths.document, FOLDER);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

export function offlineFileFor(documentId: string, version: string | null, extension: string): File {
  return new File(offlineDirectory(), `${safe(documentId)}__${safe(version ?? 'latest')}.${extension}`);
}

export function fileExists(uri: string): boolean {
  try {
    const file = new File(uri);
    return file.exists && (file.size ?? 0) > 0;
  } catch {
    return false;
  }
}

export function fileSize(uri: string): number {
  try {
    return new File(uri).size ?? 0;
  } catch {
    return 0;
  }
}

export function removeFiles(uris: string[]): void {
  for (const uri of uris) {
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
    } catch {
      // Le fichier sera nettoyé à la prochaine « libération d'espace ».
    }
  }
}

export function removeAllOfflineFiles(): void {
  try {
    const directory = new Directory(Paths.document, FOLDER);
    if (directory.exists) directory.delete();
  } catch {
    // rien à faire
  }
}

// Espace libre sur le téléphone (octets), ou null si le système ne le dit pas.
export function freeDiskBytes(): number | null {
  try {
    const free = Paths.availableDiskSpace;
    return typeof free === 'number' ? free : null;
  } catch {
    return null;
  }
}
