import { useState } from 'react';
import { TEST_USER, USE_GOOGLE_SIGNIN } from '../config/authMode';
import { isAuthError, type AuthErrorKind } from '../models/auth.errors';
import { pickGoogleAccount } from '../services/googleSignInService';
import { signInWithGoogle } from '../services/authService';
import { useAuth } from './AuthContext';

export function useLoginViewModel() {
  const { signIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthErrorKind | null>(null);

  const handleGoogleLogin = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      // Mode test (voir config/authMode.ts) : on ouvre la session sans passer par Google.
      if (!USE_GOOGLE_SIGNIN) {
        signIn(TEST_USER);
        return;
      }

      const account = await pickGoogleAccount();
      if (!account) return; // fenêtre Google fermée : rien à faire

      // Le backend vérifie le jeton et rattache le compte à une école.
      const appUser = await signInWithGoogle(account.idToken, account.user);
      signIn(appUser);
    } catch (caught) {
      setError(isAuthError(caught) ? caught.kind : 'unknown');
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, error, handleGoogleLogin };
}