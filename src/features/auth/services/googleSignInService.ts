import { createAuthError } from '../models/auth.errors';
import type { AuthUser } from '../models/auth.user';

type GoogleModule = typeof import('@react-native-google-signin/google-signin');

export type GoogleAccount = { user: AuthUser; idToken: string };

let configured = false;

// Le module natif n'est chargé qu'au moment d'utiliser Google : Expo Go ne le contient pas,
// et un import au démarrage ferait planter l'application même quand Google n'est pas utilisé.
function loadGoogle(): GoogleModule {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const google = require('@react-native-google-signin/google-signin') as GoogleModule;
  if (!configured) {
    google.GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      offlineAccess: false,
    });
    configured = true;
  }
  return google;
}

// Ouvre la fenêtre Google. Renvoie null si l'utilisateur la ferme sans choisir de compte.
export async function pickGoogleAccount(): Promise<GoogleAccount | null> {
  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = loadGoogle();

  try {
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;

    const { user, idToken } = response.data;
    return {
      user: { id: user.id, name: user.name, email: user.email, photo: user.photo },
      idToken: idToken ?? '',
    };
  } catch (caught) {
    if (isErrorWithCode(caught)) {
      console.warn('Google sign-in error:', caught);
      if (caught.code === statusCodes.IN_PROGRESS) return null;
      if (caught.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw createAuthError('play_services');
      }
    }
    throw caught;
  }
}