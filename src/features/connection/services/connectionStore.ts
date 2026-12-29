import { AppState } from 'react-native';
import type { ConnectionStatus } from '../models/connection.type';
import { probeConnection } from './connectionService';

// État de la connexion partagé par toute l'application.
// - la sonde (voir connectionService) dit si NOTRE serveur répond ;
// - expo-network (cours, chap. 2) prévient tout de suite d'un changement de réseau
//   et indique s'il s'agit du Wi-Fi ou des données mobiles.

export type NetworkKind = 'wifi' | 'cellular' | 'other' | 'none' | 'unknown';

type NetworkModule = typeof import('expo-network');

let status: ConnectionStatus = 'stable'; // optimiste jusqu'à la première mesure
let kind: NetworkKind = 'unknown';
const listeners = new Set<() => void>();
let users = 0;
let stopMonitoring: (() => void) | null = null;
let probing: Promise<ConnectionStatus> | null = null;

function loadNetwork(): NetworkModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-network');
  } catch {
    return null; // module absent de ce build : la sonde seule suffit
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

function setStatus(next: ConnectionStatus) {
  if (next === status) return;
  const previous = status;
  status = next;
  emit();
  transitionHandlers.forEach((handler) => handler(previous, next));
}

function setKind(next: NetworkKind) {
  if (next === kind) return;
  kind = next;
  emit();
}

function kindOf(type: unknown): NetworkKind {
  const value = String(type ?? '').toUpperCase();
  if (value === 'WIFI') return 'wifi';
  if (value === 'CELLULAR') return 'cellular';
  if (value === 'NONE') return 'none';
  if (value === '' || value === 'UNKNOWN') return 'unknown';
  return 'other'; // ethernet, vpn, bluetooth…
}

// ---------- Lecture ----------
export const getConnectionStatus = () => status;
export const getNetworkKind = () => kind;
// Faux seulement quand on sait qu'il n'y a pas de réseau : « instable » reste une tentative possible.
export const isOnline = () => status !== 'offline';
export function subscribeConnection(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Appelé quand l'état change (ancien, nouveau) : sert à envoyer la file d'attente au retour du réseau.
type TransitionHandler = (from: ConnectionStatus, to: ConnectionStatus) => void;
const transitionHandlers = new Set<TransitionHandler>();
export function onConnectionChange(handler: TransitionHandler): () => void {
  transitionHandlers.add(handler);
  return () => transitionHandlers.delete(handler);
}

// ---------- Mesure ----------
export function refreshConnection(): Promise<ConnectionStatus> {
  if (probing) return probing;
  probing = (async () => {
    try {
      const network = loadNetwork();
      if (network) {
        try {
          const state = await network.getNetworkStateAsync();
          setKind(kindOf(state.type));
          if (state.isConnected === false) {
            setStatus('offline'); // inutile d'attendre la sonde : l'appareil n'a aucun réseau
            return 'offline' as ConnectionStatus;
          }
        } catch {
          // on s'appuie sur la sonde
        }
      }
      const next = await probeConnection();
      setStatus(next);
      return next;
    } finally {
      probing = null;
    }
  })();
  return probing;
}

function startMonitoring(intervalMs: number): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;
  const stopTimer = () => {
    if (timer) clearInterval(timer);
    timer = undefined;
  };
  const startTimer = () => {
    void refreshConnection();
    timer = setInterval(() => void refreshConnection(), intervalMs);
  };

  startTimer();
  const appState = AppState.addEventListener('change', (state) => {
    stopTimer();
    if (state === 'active') startTimer();
  });

  let networkSubscription: { remove: () => void } | null = null;
  const network = loadNetwork();
  if (network) {
    try {
      networkSubscription = network.addNetworkStateListener((event) => {
        setKind(kindOf(event.type));
        if (event.isConnected === false) setStatus('offline');
        else void refreshConnection(); // réseau revenu : on vérifie que le serveur répond
      });
    } catch {
      networkSubscription = null;
    }
  }

  return () => {
    stopTimer();
    appState.remove();
    networkSubscription?.remove();
  };
}

// Plusieurs écrans peuvent demander la surveillance : elle ne tourne qu'une fois.
export function acquireMonitoring(intervalMs = 10_000): () => void {
  users += 1;
  if (users === 1) stopMonitoring = startMonitoring(intervalMs);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    users -= 1;
    if (users === 0) {
      stopMonitoring?.();
      stopMonitoring = null;
    }
  };
}
