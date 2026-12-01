import type { ConnectionStatus } from '../models/connection.type';

// Adresse jointe pour tester la connexion (réponse vide 204, très légère).
// Elle peut être remplacée par l'adresse de contrôle du backend quand il existera.
const PROBE_URL = process.env.EXPO_PUBLIC_CONNECTIVITY_URL ?? 'https://clients3.google.com/generate_204';
const TIMEOUT_MS = 5000; // au-delà : connexion jugée instable
const SLOW_MS = 1500; // réponse lente : connexion jugée instable

export async function probeConnection(): Promise<ConnectionStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    await fetch(PROBE_URL, { method: 'HEAD', signal: controller.signal });
    return Date.now() - startedAt > SLOW_MS ? 'unstable' : 'stable';
  } catch {
    // Délai dépassé : le réseau existe mais répond trop lentement.
    // Échec immédiat : aucune connexion.
    return controller.signal.aborted ? 'unstable' : 'offline';
  } finally {
    clearTimeout(timer);
  }
}
