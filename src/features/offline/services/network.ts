import { isAxiosError } from 'axios';

// Vrai quand l'échec vient du réseau (coupure, délai dépassé), pas d'une réponse du serveur.
export function isNetworkFailure(error: unknown): boolean {
  if (isAxiosError(error)) return !error.response;
  return typeof error === 'object' && error !== null && (error as { kind?: unknown }).kind === 'network';
}

// L'enregistrement local ne doit jamais faire échouer une lecture qui a réussi sur le serveur.
export async function quietly<T>(work: Promise<T>): Promise<T | undefined> {
  try {
    return await work;
  } catch (error) {
    if (__DEV__) console.warn('[offline] écriture locale ignorée', error);
    return undefined;
  }
}
