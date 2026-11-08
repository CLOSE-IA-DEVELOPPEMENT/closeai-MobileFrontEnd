import { useCallback, useEffect, useState } from 'react';
import {
  getSpace,
  listDocuments,
  newId,
  refreshSpaceCounts,
  saveDocument,
} from '../storage/spaceStorage';
import type { Space, SpaceDocument } from '../types';
import { extensionOf } from '../utils/format';

export type ImportedFile = { name: string; size?: number | null };

export function useSpaceDetail(spaceId: string) {
  const [space, setSpace] = useState<Space | null>(null);
  const [documents, setDocuments] = useState<SpaceDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    const [loadedSpace, loadedDocuments] = await Promise.all([
      getSpace(spaceId),
      listDocuments(spaceId),
    ]);
    return { loadedSpace, loadedDocuments };
  }, [spaceId]);

  // Chargement initial, annulé si l'écran se démonte ou si l'identifiant change.
  useEffect(() => {
    let cancelled = false;
    load()
      .then(({ loadedSpace, loadedDocuments }) => {
        if (cancelled) return;
        setSpace(loadedSpace);
        setDocuments(loadedDocuments);
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [load]);

  // Rechargement déclenché par une action de l'utilisateur (après un import).
  const reload = useCallback(async () => {
    try {
      const { loadedSpace, loadedDocuments } = await load();
      setSpace(loadedSpace);
      setDocuments(loadedDocuments);
    } catch {
      setError(true);
    }
  }, [load]);

  // Les documents importés sont en attente : le traitement (indexation, OCR) est
  // réalisé côté serveur, pas encore branché.
  const importDocuments = useCallback(
    async (files: ImportedFile[]) => {
      const createdAt = new Date().toISOString();
      for (const file of files) {
        await saveDocument({
          id: newId(),
          spaceId,
          name: file.name,
          extension: extensionOf(file.name),
          size: file.size ?? null,
          createdAt,
          status: 'pending',
        });
      }
      await refreshSpaceCounts(spaceId);
      await reload();
    },
    [spaceId, reload],
  );

  return { space, documents, loading, error, importDocuments };
}
