import type { AuthUser } from '../models/auth.user';
import { createAuthError, type AuthErrorKind } from '../models/auth.errors';
import { setAccessToken } from '@/shared/api/httpClient';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const MOCK_ERROR = process.env.EXPO_PUBLIC_MOCK_AUTH_ERROR as AuthErrorKind | undefined;
const ALLOW_MOCK = process.env.EXPO_PUBLIC_ALLOW_MOCK_AUTH === 'true';


const BACKEND_CODES: Record<string, AuthErrorKind> = {
  ACCOUNT_NOT_FOUND: 'account_not_found',
  ACCOUNT_SUSPENDED: 'account_suspended',
  DOMAIN_NOT_ALLOWED: 'domain_not_allowed',
  SESSION_EXPIRED: 'session_expired',
};

export async function signInWithGoogle(idToken: string, googleUser: AuthUser): Promise<AuthUser> {
  
  if (!API_URL) {
    if (!__DEV__ && !ALLOW_MOCK) throw createAuthError('unknown');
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

  
    const data = await response.json();
 
  setAccessToken(typeof data.accessToken === 'string' ? data.accessToken : null);
  return data.user as AuthUser;
}