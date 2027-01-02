import { useNotifications } from '@/features/notifications';
import { useAuth } from '@/features/auth';
import { useNewReportReplies } from '@/features/chat/viewmodels/useNewReportReplies';
import { useConnectionStatus } from '@/features/connection';
import { useOutboxCounts } from '@/features/offline/viewmodels/useOffline';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import type { MenuItem } from '../models/menu.types';
import { getInitials } from '../utils/initials';


export function useMenuViewModel() {
  const t = useStrings();
  const { user } = useAuth();
  const connection = useConnectionStatus();
  const pathname = usePathname();

  const name = user?.name?.trim() || user?.email.split('@')[0] || '';
  const role = user?.role ? t.menu.roles[user.role] : null;
  const school = user?.schoolName?.trim() || null;
  const roleLine = [role, school].filter(Boolean).join(' · ');

  // À brancher sur la file de synchronisation quand le mode hors ligne (SQLite) sera réalisé.
  const outbox = useOutboxCounts();
  const unread = useNotifications().unreadCount;
  const pendingSync = outbox.questions + outbox.actions;

  const newReplies = useNewReportReplies();

  const items: MenuItem[] = [
    { key: 'home', label: t.menu.home, icon: 'home-outline', href: routes.home, active: pathname === '/home' },
    { key: 'spaces', label: t.menu.spaces, icon: 'folder-open-outline', href: routes.spaces, active: pathname.startsWith('/spaces') },
    { key: 'conversations', label: t.menu.conversations, icon: 'chatbubbles-outline', href: routes.conversations, active: pathname.startsWith('/conversations') },
    {
      key: 'reports',
      label: t.menu.reports,
      icon: 'flag-outline',
      href: routes.reports,
      active: pathname.startsWith('/reports'),
      badge: newReplies > 0 ? t.menu.newReplies(newReplies) : undefined,
    },
    { key: 'history', label: t.menu.history, icon: 'time-outline', href: routes.history, active: pathname.startsWith('/history') },
    {
      key: 'notifications',
      label: t.menu.notifications,
      icon: 'notifications-outline',
      href: routes.notifications,
      active: pathname.startsWith('/notifications'),
      badge: unread > 0 ? String(unread) : undefined,
    },
    { key: 'profile', label: t.menu.profile, icon: 'person-outline', href: routes.profile, active: pathname.startsWith('/profile') },
    {
      key: 'offline',
      label: t.menu.offline,
      icon: 'cloud-offline-outline',
      href: routes.offlineSync,
      active: false,
      badge: pendingSync > 0 ? t.menu.pending(pendingSync) : undefined,
    },
    { key: 'settings', label: t.menu.settings, icon: 'settings-outline', href: routes.settings, active: pathname.startsWith('/settings') },
    { key: 'about', label: t.menu.about, icon: 'information-circle-outline', href: routes.about, active: pathname.startsWith('/legal') },
  ];

  const arItem: MenuItem = {
    key: 'ar',
    label: t.menu.ar,
    icon: 'scan-outline',
    href: routes.assistanceAR,
    active: pathname.startsWith('/assistance'),
  };
  const scannerItem: MenuItem = {
    key: 'scanner',
    label: t.menu.scanner,
    icon: 'camera-outline',
    href: routes.scannerAR,
    active: pathname === '/ar',
  };

  return {
    name,
    email: user?.email ?? '',
    initials: getInitials(name),
    photo: user?.photo ?? null,
    roleLine,
    connection,
    items,
    arItem,
    scannerItem,
    version: Constants.expoConfig?.version ?? '',
  };
}
