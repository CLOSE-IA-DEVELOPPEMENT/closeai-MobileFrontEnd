import { useCallback, useRef, useState } from 'react';
import { USE_GOOGLE_SIGNIN } from '../config/authMode';
import { isAuthError, type AuthErrorKind } from '../models/auth.errors';
import { pickGoogleAccount, signOutGoogle } from '../services/googleSignInService';
import { signInWithGoogle } from '../services/authService';
import { useAuth } from './AuthContext';

export type LoginErrorState = {
  kind: AuthErrorKind;
  detail?: string;
};

// idle : écran de connexion · picking : fenêtre Google ouverte · verifying : le serveur vérifie le compte.
export type LoginPhase = 'idle' | 'picking' | 'verifying';

export function useLoginViewModel() {
  const { signIn, authError, clearAuthError } = useAuth();
  const [phase, setPhase] = useState<LoginPhase>('idle');
  const [error, setError] = useState<LoginErrorState | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  // Jeton Google déjà obtenu : « Vérifier à nouveau » le renvoie sans rouvrir la fenêtre Google.
  const lastToken = useRef<string | null>(null);

  const fail = (caught: unknown) => {
    if (isAuthError(caught)) setError({ kind: caught.kind, detail: caught.detail });
    else setError({ kind: 'unknown', detail: caught instanceof Error ? caught.message : String(caught) });
  };

  const verify = useCallback(
    async (idToken: string) => {
      setPhase('verifying');
      try {
        // Le backend vérifie le jeton, puis n'ouvre la session que si le compte existe déjà en BD.
        const appUser = await signInWithGoogle(idToken);
        signIn(appUser);
      } catch (caught) {
        fail(caught);
      } finally {
        setPhase('idle');
      }
    },
    [signIn],
  );

  const handleGoogleLogin = useCallback(async () => {
    if (phase !== 'idle') return;
    setPhase('picking');
    setError(null);
    clearAuthError();
    lastToken.current = null;

    try {
      // Mode test (voir config/authMode.ts) : on ouvre la session sans passer par Google.
      if (!USE_GOOGLE_SIGNIN) {
        // Jamais dans l'application publiée : le compte de test n'y est pas embarqué.
        if (__DEV__) {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const { TEST_USER } = require('../mocks/devSession') as typeof import('../mocks/devSession');
          signIn(TEST_USER);
        }
        setPhase('idle');
        return;
      }

      const account = await pickGoogleAccount();
      if (!account) {
        setPhase('idle'); // fenêtre Google fermée : rien à faire
        return;
      }
      lastToken.current = account.idToken;
      setEmail(account.user.email);
      await verify(account.idToken);
    } catch (caught) {
      // Efface le cache Google local pour permettre de choisir un autre compte au prochain essai.
      if (lastToken.current) void signOutGoogle();
      fail(caught);
      setPhase('idle');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, clearAuthError, signIn, verify]);

  // « Vérifier à nouveau » / « Réessayer ».
  const retry = useCallback(async () => {
    if (phase !== 'idle') return;
    setError(null);
    clearAuthError();
    if (lastToken.current) await verify(lastToken.current);
    else await handleGoogleLogin();
  }, [phase, clearAuthError, verify, handleGoogleLogin]);

  // « Utiliser un autre compte Google » : oublie le compte choisi et rouvre la fenêtre Google.
  const chooseAnotherAccount = useCallback(async () => {
    if (phase !== 'idle') return;
    setError(null);
    clearAuthError();
    lastToken.current = null;
    setEmail(null);
    await signOutGoogle().catch(() => {});
    await handleGoogleLogin();
  }, [phase, clearAuthError, handleGoogleLogin]);

  const activeError: LoginErrorState | null = error ?? (authError ? { kind: authError } : null);

  return {
    phase,
    isLoading: phase === 'picking',
    error: activeError,
    email,
    handleGoogleLogin,
    retry,
    chooseAnotherAccount,
  };
}
