import { useSyncExternalStore } from 'react';
import Constants from 'expo-constants';
import { compareVersions } from '../utils/version';

// État global de l'application vu par le réseau : maintenance du serveur, mise à jour obligatoire.
export type AppStatus = {
  maintenance: boolean;
  // Version minimale exigée par le serveur ; null si aucune mise à jour n'est requise.
  requiredVersion: string | null;
};

let state: AppStatus = { maintenance: false, requiredVersion: null };
let ignoreMaintenanceUntil = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const installedVersion = (): string => Constants.expoConfig?.version ?? '1.0.0';

export const getAppStatus = () => state;
export function subscribeAppStatus(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const useAppStatus = () => useSyncExternalStore(subscribeAppStatus, getAppStatus, getAppStatus);

export function setMaintenance(active: boolean) {
  if (active && Date.now() < ignoreMaintenanceUntil) return;
  if (state.maintenance === active) return;
  state = { ...state, maintenance: active };
  emit();
}

// « Voir les contenus hors ligne » : on n'affiche plus l'écran de maintenance pendant une minute.
export function dismissMaintenance() {
  ignoreMaintenanceUntil = Date.now() + 60_000;
  setMaintenance(false);
}

export function setRequiredVersion(version: string | null) {
  // Si l'application installée est déjà assez récente, la demande est ignorée.
  const required = version && compareVersions(installedVersion(), version) < 0 ? version : null;
  if (state.requiredVersion === required) return;
  state = { ...state, requiredVersion: required };
  emit();
}

// Appelé par le client HTTP pour chaque réponse.
export function observeResponse(status: number | undefined, data: unknown, url: string, headers?: Record<string, unknown>) {
  const body = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  const code = typeof body.code === 'string' ? body.code : undefined;

  if (status === 426 || code === 'APP_UPDATE_REQUIRED') {
    const min = typeof body.minVersion === 'string' ? body.minVersion : typeof headers?.['x-min-app-version'] === 'string' ? (headers['x-min-app-version'] as string) : '9999.0.0';
    setRequiredVersion(min);
    return;
  }
  if (status !== undefined && status >= 200 && status < 400) {
    setMaintenance(false);
    return;
  }
  // Sur ces routes, un 503 sans code vient d'un seul service (RAG, antivirus) : l'écran concerné l'explique lui-même.
  // Une vraie maintenance du serveur porte toujours le code MAINTENANCE.
  const handledLocally = /\/(messages|search|locate|analyze|assist|sources|photos?)(\/|\?|$)/.test(url);
  if (status === 503 && (code === 'MAINTENANCE' || (code === undefined && !handledLocally))) setMaintenance(true);
}
