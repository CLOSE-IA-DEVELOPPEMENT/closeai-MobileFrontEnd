import type { AuthUser } from '../models/auth.user';


const GOOGLE_SIGNIN_ENABLED = false ;


export const USE_GOOGLE_SIGNIN = !__DEV__ || GOOGLE_SIGNIN_ENABLED;

// Compte utilisé quand Google est désactivé.
export const TEST_USER: AuthUser = {
  id: 'test-user',
  name: 'Utilisateur de test',
  email: 'test@dev.local',
  photo: null,
};