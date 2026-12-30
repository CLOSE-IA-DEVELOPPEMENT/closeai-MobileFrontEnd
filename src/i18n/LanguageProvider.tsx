import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { en } from './en';
import { fr, type Strings } from './fr';

export type Locale = 'fr' | 'en';
export const LOCALES: Locale[] = ['fr', 'en'];

const dictionaries: Record<Locale, Strings> = { fr, en };
const INTL_TAG: Record<Locale, string> = { fr: 'fr-FR', en: 'en-GB' };
const KEY = 'closeia.locale';

// Langue courante, lisible hors des composants (services, formats de date…).
let current: Locale = 'fr';

export const getLocale = (): Locale => current;
export const getStrings = (): Strings => dictionaries[current];
export const intlTag = (): string => INTL_TAG[current];

export function isLocale(value: unknown): value is Locale {
  return value === 'fr' || value === 'en';
}

export async function loadLocale(): Promise<Locale> {
  try {
    const stored = await SecureStore.getItemAsync(KEY);
    if (isLocale(stored)) current = stored;
  } catch {
    // Pas bloquant : français par défaut.
  }
  return current;
}

type Value = { locale: Locale; t: Strings; setLocale: (locale: Locale) => void };
const LanguageContext = createContext<Value>({ locale: 'fr', t: fr, setLocale: () => {} });

export function LanguageProvider({ initial, children }: { initial: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initial);
  current = locale;

  const setLocale = useCallback((next: Locale) => {
    current = next;
    setLocaleState(next);
    void SecureStore.setItemAsync(KEY, next).catch(() => {});
  }, []);

  const value = useMemo<Value>(() => ({ locale, t: dictionaries[locale], setLocale }), [locale, setLocale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// Les textes de la langue choisie. Le composant se redessine quand la langue change.
export function useStrings(): Strings {
  return useContext(LanguageContext).t;
}

export function useLocale() {
  const { locale, setLocale } = useContext(LanguageContext);
  return { locale, setLocale };
}
