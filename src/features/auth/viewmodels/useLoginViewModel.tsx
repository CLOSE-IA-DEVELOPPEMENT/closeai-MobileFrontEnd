import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { useState } from 'react';
import '../config/googleSignin';
import { useAuth } from './AuthContext';
import { signInWithGoogle } from '../services/authService';
import { isAuthError, type AuthErrorKind } from '../models/auth.errors';

export function useLoginViewModel() {
  const { signIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<AuthErrorKind | null>(null);

  const handleGoogleLogin = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      // L'utilisateur a fermé la fenêtre Google : rien à faire.
      if (!isSuccessResponse(response)) return;

      const { user, idToken } = response.data;
      const googleUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        photo: user.photo,
      };

      // Le backend vérifie le jeton et rattache le compte à une école.
      const appUser = await signInWithGoogle(idToken ?? '', googleUser);
      signIn(appUser);
    } catch (caught) {
      if (isAuthError(caught)) {
        setError(caught.kind);
        return;
      }
      if (isErrorWithCode(caught)) {
        console.warn('Google sign-in error:', caught);
        if (caught.code === statusCodes.IN_PROGRESS) return;
        if (caught.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          setError('play_services');
          return;
        }
      }
      setError('unknown');
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, error, handleGoogleLogin };
}
