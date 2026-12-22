const DEV_BYPASS_ENABLED = __DEV__ && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === 'true';

// false uniquement en développement, avec EXPO_PUBLIC_DEV_BYPASS_AUTH=true.
// Le compte de test est dans ../mocks/devSession.ts.
export const USE_GOOGLE_SIGNIN = !DEV_BYPASS_ENABLED;
