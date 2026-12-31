import { useLocale, useStrings, type Locale } from '@/i18n';
import { formatTime, parseTime, useTheme, type Appearance } from '@/themes';
import { registerForPush, openSystemSettings } from '@/features/notifications/services/pushService';
import { useDialog } from '@/shared/dialogs/DialogProvider';
import Constants from 'expo-constants';
import { useState } from 'react';

export type TimeTarget = 'darkFrom' | 'darkTo';

export function useSettingsViewModel() {
  const t = useStrings();
  const { appearance, setAppearance, isDark } = useTheme();
  const { locale, setLocale } = useLocale();
  const { confirm } = useDialog();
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
    // Active les notifications de documents : demande l'autorisation au système ; si elle est refusée, on l'explique.
    toggleDocumentNotifications: async (next: boolean) => {
      if (!next) {
        setAppearance({ notifyDocument: false });
        return;
      }
      setAppearance({ notifyDocument: true });
      const outcome = await registerForPush({ prompt: true });
      if (outcome === 'denied') {
        setAppearance({ notifyDocument: false });
        const openIt = await confirm({
          icon: 'notifications-off-outline',
          title: t.notificationCenter.permissionTitle,
          message: t.notificationCenter.permissionMessage,
          confirmLabel: t.notificationCenter.openSettings,
          cancelLabel: t.notificationCenter.notNow,
        });
        if (openIt) openSystemSettings();
      }
    },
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
