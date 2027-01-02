import { AuthProvider } from '@/features/auth';
import { OfflineProvider } from '@/features/offline';
import { getLocale, LanguageProvider, loadLocale, type Locale } from '@/i18n';
import { DialogProvider } from '@/shared/dialogs/DialogProvider';
import { AppStatusGate } from '@/shared/state/AppStatusGate';
import { RouteErrorBoundary } from '@/shared/state/RouteErrorBoundary';
import { DEFAULT_APPEARANCE, fontFiles, loadAppearance, ThemeProvider, useTheme, type Appearance } from '@/themes';
import { ActionSheetProvider } from '@expo/react-native-action-sheet';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as NativeSplash from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

// L'écran de lancement natif reste affiché tant que la police Poppins et les préférences
// (thème, langue) ne sont pas chargées : pas d'éclair de mauvaise couleur au démarrage.
void NativeSplash.preventAutoHideAsync();

// Dernier filet de sécurité : une erreur dans la mise en page racine.
export function ErrorBoundary(props: { error: Error; retry: () => Promise<void> }) {
  return (
    <LanguageProvider initial={getLocale()}>
      <ThemeProvider initial={DEFAULT_APPEARANCE}>
        <RouteErrorBoundary {...props} />
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  const [boot, setBoot] = useState<{ appearance: Appearance; locale: Locale } | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([loadAppearance(), loadLocale()]).then(([appearance, locale]) => {
      if (active) setBoot({ appearance, locale });
    });
    return () => {
      active = false;
    };
  }, []);

  const ready = (fontsLoaded || fontError) && boot !== null;
  useEffect(() => {
    if (ready) void NativeSplash.hideAsync();
  }, [ready]);

  if (!ready || !boot) return null;

  return (
    <LanguageProvider initial={boot.locale}>
      <ThemeProvider initial={boot.appearance}>
        <DialogProvider>
          <AuthProvider>
            <OfflineProvider>
              <ActionSheetProvider>
                <AppShell />
              </ActionSheetProvider>
            </OfflineProvider>
          </AuthProvider>
        </DialogProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

function AppShell() {
  const { colors, reduceMotion } = useTheme();
  return (
    <AppStatusGate>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduceMotion ? 'none' : 'fade',
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </AppStatusGate>
  );
}
