import type { AuthUser } from '../context/AuthContext';
import { createAuthError, type AuthErrorKind } from '../types/auth.errors';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const MOCK_ERROR = process.env.EXPO_PUBLIC_MOCK_AUTH_ERROR as AuthErrorKind | undefined;

// Codes renvoyés par le backend, traduits en erreurs de l'application.
// Contrat proposé : à valider avec le membre qui développe l'API.
const BACKEND_CODES: Record<string, AuthErrorKind> = {
  ACCOUNT_NOT_FOUND: 'account_not_found',
  ACCOUNT_SUSPENDED: 'account_suspended',
  DOMAIN_NOT_ALLOWED: 'domain_not_allowed',
  SESSION_EXPIRED: 'session_expired',
};

export async function signInWithGoogle(idToken: string, googleUser: AuthUser): Promise<AuthUser> {
  // Sans API configurée : accepté uniquement en développement.
  if (!API_URL) {
    if (!__DEV__) throw createAuthError('unknown');
    if (MOCK_ERROR) throw createAuthError(MOCK_ERROR);
    return googleUser;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
  } catch {
    throw createAuthError('network');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw createAuthError(BACKEND_CODES[String(body?.code)] ?? 'unknown');
  }

  // TODO : quand le backend existe, stocker l'accessToken avec expo-secure-store
  // et l'envoyer dans l'en-tête Authorization des requêtes suivantes.
  const data = await response.json();
  return data.user as AuthUser;
}