import { useConnectionStatus, useNetworkKind } from '@/features/connection';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useFocusEffect } from 'expo-router';
import type { OfflineSpaceInfo, PendingQuestion, StorageInfo } from '../models/offline.types';
import { deleteQuestion, listQuestions, updateQuestionText } from '../repositories/outbox';
import { listLocalSpaces } from '../repositories/spaces';
import { flushOutbox } from '../services/outboxService';
import { getOutboxCounts, notifyOutboxChanged, onOutboxChanged, subscribeOutbox } from '../services/outboxStore';
import { getLastSyncAt, getWifiOnly, setWifiOnly, subscribeSettings } from '../services/settings';
import { chooseSpaceOffline, freeOfflineSpace, getOfflineSpaces, getStorageInfo } from '../services/storage';
import {
  cancelSync,
  getSyncSnapshot,
  pauseSync,
  resumeSync,
  startSync,
  subscribeSync,
} from '../services/syncEngine';

export function useSyncSnapshot() {
  return useSyncExternalStore(subscribeSync, getSyncSnapshot, getSyncSnapshot);
}

export function useOutboxCounts() {
  return useSyncExternalStore(subscribeOutbox, getOutboxCounts, getOutboxCounts);
}

export function useWifiOnly(): boolean {
  return useSyncExternalStore(subscribeSettings, getWifiOnly, getWifiOnly);
}

export function useLastSyncAt(): string | null {
  return useSyncExternalStore(subscribeSettings, getLastSyncAt, getLastSyncAt);
}

// ---------- Écran « Hors ligne et synchronisation » ----------
export function useOfflineOverview() {
  const connection = useConnectionStatus();
  const networkKind = useNetworkKind();
  const sync = useSyncSnapshot();
  const counts = useOutboxCounts();
  const wifiOnly = useWifiOnly();
  const lastSyncAt = useLastSyncAt();

  const [spaces, setSpaces] = useState<OfflineSpaceInfo[]>([]);
  const [storage, setStorage] = useState<StorageInfo>({ usedBytes: 0, limitBytes: 0 });
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const [list, info] = await Promise.all([getOfflineSpaces(), getStorageInfo()]);
    setSpaces(list);
    setStorage(info);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  // Recalcule quand une synchronisation se termine ou progresse d'un fichier.
  const syncMarker = `${sync.phase}:${sync.steps.documents.done}`;
  useEffect(() => {
    void reload();
  }, [syncMarker, reload]);

  const toggleSpace = useCallback(
    async (spaceId: string, offline: boolean) => {
      setSpaces((current) => current.map((space) => (space.id === spaceId ? { ...space, offline } : space)));
      await chooseSpaceOffline(spaceId, offline);
      await reload();
      // Un espace qu'on vient de choisir est téléchargé tout de suite si le réseau le permet.
      if (offline) void startSync({ trigger: 'auto' });
    },
    [reload],
  );

  const free = useCallback(async () => {
    await freeOfflineSpace();
    await reload();
  }, [reload]);

  return {
    connection,
    networkKind,
    sync,
    pendingCount: counts.questions + counts.actions,
    wifiOnly,
    setWifiOnly,
    lastSyncAt,
    spaces,
    storage,
    loading,
    toggleSpace,
    free,
    syncNow: (allowCellular = false) => startSync({ trigger: 'manual', allowCellular }),
  };
}

// ---------- Écran « Synchronisation » ----------
export function useSyncProgress() {
  const sync = useSyncSnapshot();
  const counts = useOutboxCounts();
  return {
    sync,
    pendingCount: counts.questions + counts.actions,
    pause: pauseSync,
    resume: resumeSync,
    cancel: cancelSync,
    retry: (allowCellular = false) => startSync({ trigger: 'manual', allowCellular }),
  };
}

// ---------- Écran « Questions en attente » ----------
export function usePendingQuestions() {
  const connection = useConnectionStatus();
  const [items, setItems] = useState<PendingQuestion[]>([]);
  const [spaceNames, setSpaceNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const [questions, spaces] = await Promise.all([listQuestions(), listLocalSpaces()]);
    setItems(questions);
    setSpaceNames(Object.fromEntries(spaces.map((space) => [space.id, space.name])));
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
      return onOutboxChanged(() => void reload());
    }, [reload]),
  );
  const counts = useOutboxCounts();
  useEffect(() => {
    void reload();
  }, [counts.questions, counts.sending, counts.failed, reload]);

  const edit = useCallback(async (id: string, text: string) => {
    const clean = text.trim();
    if (!clean) return false;
    const ok = await updateQuestionText(id, clean);
    notifyOutboxChanged();
    return ok;
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteQuestion(id);
    notifyOutboxChanged();
  }, []);

  const sendNow = useCallback(() => flushOutbox({ includeFailed: true }), []);

  const sending = counts.sending > 0;
  return { items, spaceNames, loading, connection, sending, edit, remove, sendNow };
}
