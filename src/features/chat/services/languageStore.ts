import { useEffect, useSyncExternalStore } from 'react';
import { isLanguageCode, type LanguageCode } from '../utils/languages';

// Langue choisie dans le chat : gardée sur le téléphone (expo-secure-store, déjà dans l'application)
// et partagée par tous les écrans.
const KEY = 'closeia.chatLanguage';

type SecureStoreModule = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
};

function secureStore(): SecureStoreModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-secure-store') as SecureStoreModule;
  } catch {
    return null;
  }
}

let current: LanguageCode = 'auto';
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function getChatLanguage(): LanguageCode {
  return current;
}

export function setChatLanguage(code: LanguageCode): void {
  if (code === current) return;
  current = code;
  emit();
  void secureStore()
    ?.setItemAsync(KEY, code)
    .catch(() => undefined);
}

export async function loadChatLanguage(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    const stored = await secureStore()?.getItemAsync(KEY);
    if (isLanguageCode(stored) && stored !== current) {
      current = stored;
      emit();
    }
  } catch {
    // Pas de langue gardée : « automatique ».
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useChatLanguage(): LanguageCode {
  useEffect(() => {
    void loadChatLanguage();
  }, []);
  return useSyncExternalStore(subscribe, getChatLanguage, getChatLanguage);
}
