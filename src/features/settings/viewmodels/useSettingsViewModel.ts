import { useLocale, useStrings, type Locale } from '@/i18n';
import { formatTime, parseTime, useTheme, type Appearance } from '@/themes';
import Constants from 'expo-constants';
import { useState } from 'react';

export type TimeTarget = 'darkFrom' | 'darkTo';

export function useSettingsViewModel() {
  const t = useStrings();
  const { appearance, setAppearance, isDark } = useTheme();
  const { locale, setLocale } = useLocale();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [timeTarget, setTimeTarget] = useState<TimeTarget | null>(null);

  return {
    appearance,
    isDark,
    locale,
    languageLabel: t.settings.languages[locale],
    version: Constants.expoConfig?.version ?? '',
    languageOpen,
    openLanguage: () => setLanguageOpen(true),
    closeLanguage: () => setLanguageOpen(false),
    chooseLanguage: (next: Locale) => {
      setLocale(next);
      setLanguageOpen(false);
    },
    update: (changes: Partial<Appearance>) => setAppearance(changes),
    timeTarget,
    openTime: (target: TimeTarget) => setTimeTarget(target),
    closeTime: () => setTimeTarget(null),
    timeValue: timeTarget ? parseTime(appearance[timeTarget]) : 0,
    confirmTime: (minutes: number) => {
      if (timeTarget) setAppearance({ [timeTarget]: formatTime(minutes) } as Partial<Appearance>);
      setTimeTarget(null);
    },
  };
}
