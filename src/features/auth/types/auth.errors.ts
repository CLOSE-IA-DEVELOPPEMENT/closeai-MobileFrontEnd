export type AuthErrorKind =
  | 'network'
  | 'account_not_found'
  | 'account_suspended'
  | 'domain_not_allowed'
  | 'session_expired'
  | 'play_services'
  | 'unknown';

export type AuthError = Error & { kind: AuthErrorKind };

export function createAuthError(kind: AuthErrorKind): AuthError {
  return Object.assign(new Error(kind), { kind });
}

export function isAuthError(value: unknown): value is AuthError {
  return typeof value === 'object' && value !== null && 'kind' in value;
}