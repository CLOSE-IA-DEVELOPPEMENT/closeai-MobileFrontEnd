import { useAuth } from '@/features/auth';
import { acquireMonitoring, isOnline, onConnectionChange, refreshConnection } from '@/features/connection';
import { useEffect, useRef, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { SyncDoneToast } from '../views/components/SyncDoneToast';
import { flushOutbox } from '../services/outboxService';
import { refreshOutboxCounts } from '../services/outboxStore';
import { startAutoSync } from '../services/syncEngine';
import { bindUser, currentBoundUser } from '../services/userScope';

// Cycle de vie du mode hors ligne : il prépare la base pour le compte connecté, surveille le réseau,
// envoie la file d'attente et lance les synchronisations automatiques. Aucun écran à afficher.
export function OfflineProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const ready = useRef<Promise<void>>(Promise.resolve());
  const bound = useRef<string | null>(null);

  // Pendant le rendu, avant que les écrans enfants ne lisent la base : la base est verrouillée
  // jusqu'à ce qu'elle appartienne bien au compte connecté (voir userScope).
  if (userId && bound.current !== userId) {
    bound.current = userId;
    ready.current = bindUser(userId).catch(() => undefined);
  }

  useEffect(() => {
    if (!userId) return;
    const release = acquireMonitoring();

    const catchUp = async (forceSync: boolean) => {
      await ready.current;
      if (currentBoundUser() !== userId || !isOnline()) return;
      await flushOutbox(); // d'abord les questions de l'utilisateur, ensuite la mise à jour des contenus
      await startAutoSync({ force: forceSync });
    };

    void refreshConnection().then(() => catchUp(false));

    // Retour du réseau : on envoie la file puis on met à jour.
    const stopTransitions = onConnectionChange((from, to) => {
      if (from === 'offline' && to !== 'offline') void catchUp(true);
    });

    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void refreshOutboxCounts();
      void refreshConnection().then(() => catchUp(false));
    });

    return () => {
      release();
      stopTransitions();
      appState.remove();
    };
  }, [userId]);

  return (
    <>
      {children}
      {userId ? <SyncDoneToast /> : null}
    </>
  );
}
