import { getMeta, setMeta } from '../repositories/meta';

// Réglages du mode hors ligne, gardés dans la base locale.
export const OFFLINE_QUOTA_BYTES = 2 * 1024 * 1024 * 1024; // 2 Go, comme sur la maquette

let wifiOnly = true; // par défaut : ne pas consommer les données mobiles
let lastSyncAt: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function subscribeSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getWifiOnly = () => wifiOnly;
export const getLastSyncAt = () => lastSyncAt;

export async function loadSettings(): Promise<void> {
  wifiOnly = (await getMeta('wifi_only')) !== '0';
  lastSyncAt = await getMeta('last_sync_at');
  emit();
}

export async function setWifiOnly(value: boolean): Promise<void> {
  wifiOnly = value;
  emit();
  await setMeta('wifi_only', value ? '1' : '0');
}

export async function recordSync(at: string): Promise<void> {
  lastSyncAt = at;
  emit();
  await setMeta('last_sync_at', at);
}

export function resetSettings(): void {
  wifiOnly = true;
  lastSyncAt = null;
  emit();
}
