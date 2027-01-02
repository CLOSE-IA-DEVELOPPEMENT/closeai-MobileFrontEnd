import { httpClient, isApiConfigured } from '@/shared/api/httpClient';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Linking, Platform } from 'react-native';

// Notifications du téléphone (même application fermée) via Expo + FCM.
// Le module est chargé à la demande : un APK plus ancien, sans expo-notifications, continue de fonctionner.
type NotificationsModule = typeof import('expo-notifications');

const TOKEN_KEY = 'closeia.pushToken';
let module_: NotificationsModule | null | undefined;
let handlerSet = false;

export function loadNotifications(): NotificationsModule | null {
  if (module_ !== undefined) return module_;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    module_ = require('expo-notifications') as NotificationsModule;
    if (!module_.setNotificationHandler) module_ = null;
  } catch {
    module_ = null;
  }
  return module_;
}

// Au premier plan, l'application affiche elle-même un message : le système n'ajoute pas de bandeau.
export function configureNotificationHandler(): void {
  const Notifications = loadNotifications();
  if (!Notifications || handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export type PushOutcome = 'registered' | 'denied' | 'unavailable' | 'error';

// Demande l'autorisation (si besoin), récupère le jeton du téléphone et l'envoie au serveur.
export async function registerForPush(options: { prompt: boolean }): Promise<PushOutcome> {
  const Notifications = loadNotifications();
  if (!Notifications || !isApiConfigured) return 'unavailable';
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Close IA',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 100, 200],
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      if (!options.prompt) return 'denied';
      status = (await Notifications.requestPermissionsAsync()).status;
      if (status !== 'granted') return 'denied';
    }
    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
      Constants.easConfig?.projectId;
    let token: string;
    try {
      token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    } catch {
      return 'unavailable'; // FCM non configuré pour cette application : les alertes restent dans l'application
    }
    await httpClient.post('/notifications/push-token', { token, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    return 'registered';
  } catch {
    return 'error';
  }
}

// Le téléphone cesse de recevoir les notifications de ce compte (déconnexion ou réglage désactivé).
export async function unregisterPush(): Promise<void> {
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) return;
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await httpClient.delete('/notifications/push-token', { data: { token }, timeout: 8_000 });
  } catch {
    // Sans réseau : le serveur oubliera ce jeton quand un autre compte l'enregistrera.
  }
}

export async function pushPermissionDenied(): Promise<boolean> {
  const Notifications = loadNotifications();
  if (!Notifications) return false;
  try {
    return (await Notifications.getPermissionsAsync()).status === 'denied';
  } catch {
    return false;
  }
}

export function openSystemSettings(): void {
  void Linking.openSettings();
}
