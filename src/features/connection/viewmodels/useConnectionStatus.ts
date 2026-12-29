import { useEffect, useSyncExternalStore } from 'react';
import type { ConnectionStatus } from '../models/connection.type';
import {
  acquireMonitoring,
  getConnectionStatus,
  getNetworkKind,
  subscribeConnection,
  type NetworkKind,
} from '../services/connectionStore';

// État de la connexion, partagé par tous les écrans : une seule surveillance tourne,
// quel que soit le nombre d'écrans qui l'utilisent.
export function useConnectionStatus(intervalMs = 10_000): ConnectionStatus {
  useEffect(() => acquireMonitoring(intervalMs), [intervalMs]);
  return useSyncExternalStore(subscribeConnection, getConnectionStatus, getConnectionStatus);
}

// Type de réseau (Wi-Fi, données mobiles…), pour la règle « synchroniser seulement en Wi-Fi ».
export function useNetworkKind(): NetworkKind {
  return useSyncExternalStore(subscribeConnection, getNetworkKind, getNetworkKind);
}
