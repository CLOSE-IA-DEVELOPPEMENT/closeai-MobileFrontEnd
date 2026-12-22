// Compte fictif pour le développement, quand EXPO_PUBLIC_DEV_BYPASS_AUTH=true.
// Chargé en développement seulement (voir useLoginViewModel.tsx).
import type { AuthUser } from '../models/auth.user';

export const TEST_USER: AuthUser = {
  id: 'test-user',
  name: 'Utilisateur de test',
  email: 'test@dev.local',
  photo: null,
  role: 'student',
};
