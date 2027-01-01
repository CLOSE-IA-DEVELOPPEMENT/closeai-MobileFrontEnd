import { useAuth } from '@/features/auth';
import { DrawerProvider } from '@/features/menu';
import { NotificationsProvider } from '@/features/notifications';
import { startSync } from '@/features/offline/services/syncEngine';
import { useStrings } from '@/i18n';
import { RouteErrorBoundary } from '@/shared/state/RouteErrorBoundary';
import { AppDialog } from '@/shared/ui';
import { useTheme } from '@/themes';
import { Redirect, Stack } from 'expo-router';

// Écran affiché si un écran de l'application plante (code d'erreur à communiquer au support).
export const ErrorBoundary = RouteErrorBoundary;

export default function MainLayout() {
  const t = useStrings();
  const { colors, reduceMotion } = useTheme();
  const { user, isReady, sessionExpired, confirmSessionExpired, accessChanged, dismissAccessChanged } = useAuth();
  if (!isReady) return null;
  if (!user) return <Redirect href="/login" />;

  return (
    <DrawerProvider>
      <NotificationsProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduceMotion ? 'none' : undefined,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      </NotificationsProvider>

      <AppDialog
        visible={sessionExpired}
        icon="lock-closed-outline"
        title={t.appState.sessionExpired.title}
        message={t.appState.sessionExpired.message}
        actions={[{ label: t.appState.sessionExpired.action, variant: 'primary', onPress: confirmSessionExpired }]}
      />
      <AppDialog
        visible={accessChanged && !sessionExpired}
        icon="sync-outline"
        title={t.appState.accessChanged.title}
        message={t.appState.accessChanged.message}
        onDismiss={dismissAccessChanged}
        actions={[
          {
            label: t.appState.accessChanged.now,
            variant: 'primary',
            onPress: () => {
              dismissAccessChanged();
              void startSync({ trigger: 'manual' });
            },
          },
          { label: t.appState.accessChanged.later, variant: 'outline', onPress: dismissAccessChanged },
        ]}
      />
    </DrawerProvider>
  );
}
