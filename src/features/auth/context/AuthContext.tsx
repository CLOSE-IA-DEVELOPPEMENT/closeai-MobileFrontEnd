import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type AuthUser = {
  id: string;
  name: string | null;
  email: string;
  photo: string | null;
};

type AuthContextValue = {
  user: AuthUser | null;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Bypass de développement : permet de tester les écrans sans passer par Google.
// Actif uniquement en mode développement (__DEV__) ET si EXPO_PUBLIC_DEV_BYPASS_AUTH=true.
// Dans un build de production, __DEV__ vaut false : le bypass n'existe pas.
const DEV_BYPASS_ENABLED = __DEV__ && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === 'true';
const DEV_USER: AuthUser = {
  id: 'dev-user',
  name: 'Utilisateur de test',
  email: 'test@dev.local',
  photo: null,
};

export function AuthProvider({ children }: { children: ReactNode }) {
  // La session est volontairement gardée en mémoire (state React) uniquement :
  // elle est perdue à chaque fermeture de l'application, ce qui permet de
  // tester la connexion en boucle.
  const [user, setUser] = useState<AuthUser | null>(DEV_BYPASS_ENABLED ? DEV_USER : null);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      signIn: (newUser) => setUser(newUser),
      signOut: () => setUser(null),
    }),
    [user],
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
