import { unregisterPush } from '@/features/notifications/services/pushService';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AuthUser } from '../models/auth.user';
import { isAuthError, type AuthErrorKind } from '../models/auth.errors';
import {
  getAccessToken,
  isApiConfigured,
  setAccessToken,
  setUnauthorizedHandler,
} from '@/shared/api/httpClient';
import {
  isJwtExpired,
  signOutFromBackend,
  verifySessionWithBackend,
} from '../services/authService';
import { signOutGoogle } from '../services/googleSignInService';
import { clearSession, loadLastLogin, loadSession, saveLastLogin, saveSession } from '../services/sessionStore';

type AuthContextValue = {
  user: AuthUser | null;
  /** Faux tant que la session enregistrée n'a pas été relue et vérifiée. */
  isReady: boolean;
  authError: AuthErrorKind | null;
  clearAuthError: () => void;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
  /** Relit le profil sur le serveur (rôle, groupes…). Silencieux : une erreur réseau ne déconnecte pas. */
  refreshProfile: () => Promise<void>;
  /** Affiche et enregistre le profil renvoyé par le serveur après une modification (ex. photo). */
  updateUser: (user: AuthUser) => Promise<void>;
  /** Date ISO de l'ouverture de la session en cours (ou de la dernière connue). */
  lastLoginAt: string | null;
  /** Le jeton a expiré ou a été révoqué : l'écran reste affiché, une fenêtre propose de se reconnecter. */
  sessionExpired: boolean;
  confirmSessionExpired: () => void;
  /** Le rôle, le groupe ou l'école de l'utilisateur ont changé côté serveur. */
  accessChanged: boolean;
  dismissAccessChanged: () => void;
};

// Signature stable des droits d'accès : sert à repérer un changement de rôle ou de groupe.
const accessSignature = (user: AuthUser) =>
  JSON.stringify([user.role ?? null, user.schoolId ?? null, [...(user.groups ?? [])].sort()]);

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorKind | null>(null);
  const [lastLoginAt, setLastLoginAt] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [accessChanged, setAccessChanged] = useState(false);

  useEffect(() => {
    setUnauthorizedHandler((code) => {
      setAccessToken(null);
      if (code === 'ACCOUNT_SUSPENDED') {
        // Compte suspendu : retour immédiat à l'écran de connexion, qui explique la situation.
        setUser(null);
        setAuthError('account_suspended');
        void clearSession();
        void signOutGoogle();
        return;
      }
      // Session expirée : l'écran reste affiché (données locales, questions en attente conservées).
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const bootstrapSession = async () => {
      try {
        void loadLastLogin().then((value) => !cancelled && setLastLoginAt(value));
        const session = await loadSession();
        if (cancelled || !session) return;

        if (isJwtExpired(session.accessToken)) {
          setAccessToken(null);
          await clearSession();
          if (!cancelled) setAuthError('session_expired');
          return;
        }

        setAccessToken(session.accessToken);
        if (!isApiConfigured) {
          if (!cancelled) setUser(session.user);
          return;
        }

        try {
          const verifiedUser = await verifySessionWithBackend();
          if (!cancelled) setUser(verifiedUser);
        } catch (err) {
          if (cancelled) return;
          // Hors ligne : on conserve la session locale non expirée pour la consultation hors connexion.
          if (isAuthError(err) && err.kind === 'network') {
            setUser(session.user);
            return;
          }
          setAccessToken(null);
          await clearSession();
          void signOutGoogle();
          if (!cancelled) {
            setUser(null);
            setAuthError(isAuthError(err) ? err.kind : 'session_expired');
          }
        }
      } finally {
        if (!cancelled) setIsReady(true);
      }
    };

    void bootstrapSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isApiConfigured) return;
    try {
      const fresh = await verifySessionWithBackend();
      // Évite un nouveau rendu de toute l'application quand rien n'a changé.
      setUser((current) => {
        if (current && accessSignature(current) !== accessSignature(fresh)) setAccessChanged(true);
        return JSON.stringify(current) === JSON.stringify(fresh) ? current : fresh;
      });
    } catch {
      // Hors ligne ou erreur passagère : on garde le profil déjà affiché.
      // Une session révoquée est traitée par le gestionnaire 401 (déconnexion).
    }
  }, []);

  const currentUserId = useRef<string | null>(null);
  useEffect(() => {
    currentUserId.current = user?.id ?? null;
  }, [user]);

  const updateUser = useCallback(async (next: AuthUser) => {
    // Déconnexion ou changement de compte pendant l'envoi : ce profil n'est plus le bon.
    if (currentUserId.current !== next.id) return;
    setUser(next);
    const accessToken = getAccessToken();
    if (!accessToken) return;
    try {
      await saveSession({ accessToken, user: next });
    } catch {
      // Le profil sera relu sur le serveur au prochain démarrage.
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isReady,
      authError,
      clearAuthError: () => setAuthError(null),
      signIn: (newUser) => {
        const now = new Date().toISOString();
        setAuthError(null);
        setSessionExpired(false);
        setAccessChanged(false);
        setLastLoginAt(now);
        void saveLastLogin(now);
        setUser(newUser);
      },
      signOut: () => {
        setAuthError(null);
        setSessionExpired(false);
        setAccessChanged(false);
        setUser(null);
        // Le téléphone ne doit plus recevoir les notifications de ce compte (la requête part avant la fin de la session).
        void Promise.race([unregisterPush(), new Promise((resolve) => setTimeout(resolve, 2000))]).finally(() => void signOutFromBackend());
        void signOutGoogle();
      },
      refreshProfile,
      updateUser,
      lastLoginAt,
      sessionExpired,
      confirmSessionExpired: () => {
        setSessionExpired(false);
        setAuthError(null);
        setUser(null);
        void clearSession();
        void signOutGoogle();
      },
      accessChanged,
      dismissAccessChanged: () => setAccessChanged(false),
    }),
    [user, isReady, authError, refreshProfile, updateUser, lastLoginAt, sessionExpired, accessChanged],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé à l'intérieur de AuthProvider");
  }
  return context;
}
