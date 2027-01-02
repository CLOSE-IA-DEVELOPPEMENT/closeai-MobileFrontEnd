import { useAuth } from '@/features/auth';
import { Toast } from '@/features/chat/views/components/Toast';
import { useConnectionStatus } from '@/features/connection';
import { routes } from '@/shared/navigation/routes';
import { useTheme } from '@/themes';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppNotification } from '../models/notification.types';
import {
  clearNotifications,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationsError,
} from '../services/notificationService';
import { configureNotificationHandler, loadNotifications, registerForPush, unregisterPush } from '../services/pushService';

type Status = 'loading' | 'done' | 'error';

type Value = {
  items: AppNotification[];
  unreadCount: number;
  status: Status;
  offline: boolean;
  refresh: () => Promise<void>;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clear: () => void;
};

const EMPTY: Value = {
  items: [],
  unreadCount: 0,
  status: 'done',
  offline: false,
  refresh: async () => {},
  markRead: () => {},
  markAllRead: () => {},
  clear: () => {},
};

const Context = createContext<Value>(EMPTY);
export const useNotifications = () => useContext(Context);

const POLL_MS = 60_000;
const TOAST_MS = 3200;
const ASKED_KEY = 'closeia.pushAsked';

// Charge les notifications du serveur, tient le compteur de la cloche, affiche un message
// quand une nouvelle arrive et enregistre le téléphone pour les notifications push.
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { appearance } = useTheme();
  const connection = useConnectionStatus();
  const offline = connection === 'offline';
  const userId = user?.id ?? null;

  const [items, setItems] = useState<AppNotification[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [toast, setToast] = useState<string | null>(null);
  const seen = useRef<Set<string> | null>(null); // null = premier chargement : pas de message
  const loading = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefs = useRef(appearance);
  prefs.current = appearance;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const refresh = useCallback(async () => {
    if (!userId || loading.current) return;
    loading.current = true;
    try {
      const result = await fetchNotifications();
      setItems(result.items);
      setStatus('done');
      if (seen.current) {
        const fresh = result.items.filter((n) => !n.read && !seen.current!.has(n.id));
        const visible = fresh.filter((n) => n.category !== 'document' || prefs.current.notifyDocument);
        if (visible.length > 0) showToast(visible[0].title);
      }
      seen.current = new Set(result.items.map((n) => n.id));
    } catch (error) {
      setStatus((current) => (current === 'done' && error instanceof NotificationsError && error.kind === 'offline' ? current : 'error'));
    } finally {
      loading.current = false;
    }
  }, [userId, showToast]);

  // Chargement, puis rafraîchissement régulier tant que l'application est ouverte.
  useEffect(() => {
    seen.current = null;
    setItems([]);
    setStatus('loading');
    if (!userId) return;
    void refresh();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void refresh();
    }, POLL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [userId, refresh]);

  // Retour du réseau : on recharge tout de suite.
  const wasOffline = useRef(offline);
  useEffect(() => {
    if (wasOffline.current && !offline) void refresh();
    wasOffline.current = offline;
  }, [offline, refresh]);

  // Notifications du téléphone : jeton enregistré si le réglage est actif ; l'autorisation est demandée une seule fois.
  useEffect(() => {
    if (!userId) return;
    configureNotificationHandler();
    let cancelled = false;
    (async () => {
      if (!appearance.notifyDocument) {
        await unregisterPush();
        return;
      }
      let prompt = false;
      try {
        prompt = (await SecureStore.getItemAsync(ASKED_KEY)) !== '1';
        if (prompt) await SecureStore.setItemAsync(ASKED_KEY, '1');
      } catch {
        prompt = false;
      }
      if (!cancelled) await registerForPush({ prompt });
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, appearance.notifyDocument]);

  // Une notification arrive (application ouverte) ou est touchée (application en arrière-plan).
  useEffect(() => {
    if (!userId) return;
    const Notifications = loadNotifications();
    if (!Notifications) return;
    const received = Notifications.addNotificationReceivedListener(() => void refresh());
    const tapped = Notifications.addNotificationResponseReceivedListener(() => router.push(routes.notifications));
    return () => {
      received.remove();
      tapped.remove();
    };
  }, [userId, refresh, router]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const markRead = useCallback((id: string) => {
    setItems((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void markNotificationRead(id).catch(() => void refresh());
  }, [refresh]);

  const markAllRead = useCallback(() => {
    setItems((current) => current.map((n) => ({ ...n, read: true })));
    void markAllNotificationsRead().catch(() => void refresh());
  }, [refresh]);

  const clear = useCallback(() => {
    setItems([]);
    seen.current = new Set();
    void clearNotifications().catch(() => void refresh());
  }, [refresh]);

  const value = useMemo<Value>(
    () => ({ items, unreadCount: items.filter((n) => !n.read).length, status, offline, refresh, markRead, markAllRead, clear }),
    [items, status, offline, refresh, markRead, markAllRead, clear],
  );

  return (
    <Context.Provider value={value}>
      {children}
      <Toast message={toast} bottom={insets.bottom + 96} />
    </Context.Provider>
  );
}
