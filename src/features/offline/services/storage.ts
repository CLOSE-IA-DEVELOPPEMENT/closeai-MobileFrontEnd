import { databaseSizeBytes } from '../db/database';
import type { OfflineSpaceInfo, StorageInfo } from '../models/offline.types';
import { detachFiles, downloadedBytes, statsBySpace } from '../repositories/documents';
import { clearAllOfflineFlags, listLocalSpaces, setSpaceOffline } from '../repositories/spaces';
import { removeAllOfflineFiles, removeFiles } from './offlineFiles';
import { OFFLINE_QUOTA_BYTES } from './settings';

export async function getStorageInfo(): Promise<StorageInfo> {
  const [files, database] = await Promise.all([downloadedBytes(), databaseSizeBytes()]);
  return { usedBytes: files + database, limitBytes: OFFLINE_QUOTA_BYTES };
}

// Les espaces avec leur état « hors ligne », le nombre de documents et le volume.
export async function getOfflineSpaces(): Promise<OfflineSpaceInfo[]> {
  const [spaces, stats] = await Promise.all([listLocalSpaces(), statsBySpace()]);
  const bySpace = new Map(stats.map((item) => [item.spaceId, item]));
  return spaces.map((space, index) => {
    const info = bySpace.get(space.id);
    return {
      id: space.id,
      name: space.name,
      offline: space.availableOffline === true,
      documentCount: info?.total ?? space.documentCount ?? 0,
      downloadedCount: info?.downloaded ?? 0,
      bytes: info?.bytes ?? 0,
      tone: index,
    };
  });
}

// Choisir (ou retirer) un espace : en le retirant, ses fichiers sont effacés du téléphone.
export async function chooseSpaceOffline(spaceId: string, offline: boolean): Promise<void> {
  await setSpaceOffline(spaceId, offline);
  if (!offline) removeFiles(await detachFiles(spaceId));
}

// « Libérer de l'espace » : efface tous les fichiers gardés pour la lecture hors ligne.
// Les conversations, les réponses et les questions en attente restent.
export async function freeOfflineSpace(): Promise<void> {
  await clearAllOfflineFlags();
  removeFiles(await detachFiles());
  removeAllOfflineFiles();
}
