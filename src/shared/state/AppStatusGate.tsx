import { useAuth } from '@/features/auth';
import { httpClient } from '@/shared/api/httpClient';
import { dismissMaintenance, installedVersion, setMaintenance, useAppStatus } from '@/shared/api/appStatus';
import { routes } from '@/shared/navigation/routes';
import { MaintenanceScreen, UpdateRequiredScreen } from '@/shared/ui';
import { useStrings } from '@/i18n';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

// Place la mise à jour obligatoire ou la maintenance par-dessus l'application (la navigation dessous est conservée).
export function AppStatusGate({ children }: { children: ReactNode }) {
  const t = useStrings();
  const router = useRouter();
  const { user } = useAuth();
  const status = useAppStatus();
  const [notice, setNotice] = useState<string | null>(null);

  const retry = async () => {
    try {
      await httpClient.get('/auth/me');
      setMaintenance(false);
      setNotice(null);
    } catch {
      setNotice(t.appState.maintenance.stillDown);
    }
  };

  return (
    <View style={styles.root}>
      {children}
      {status.requiredVersion ? (
        <View style={StyleSheet.absoluteFill}>
          <UpdateRequiredScreen installed={installedVersion()} required={status.requiredVersion} />
        </View>
      ) : status.maintenance && user ? (
        <View style={StyleSheet.absoluteFill}>
          <MaintenanceScreen
            notice={notice}
            onRetry={retry}
            onOffline={() => {
              dismissMaintenance();
              setNotice(null);
              router.push(routes.offlineSync);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
