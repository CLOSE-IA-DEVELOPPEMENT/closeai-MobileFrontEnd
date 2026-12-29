import { useAuth } from '@/features/auth';
import { useConnectionStatus } from '@/features/connection';
import { useOutboxCounts } from '@/features/offline/viewmodels/useOffline';
import { fr } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import type { MenuItem } from '../models/menu.types';
import { getInitials } from '../utils/initials';


export function useMenuViewModel() {
  const { user } = useAuth();
  const connection = useConnectionStatus();
  const pathname = usePathname();

  const name = user?.name?.trim() || user?.email.split('@')[0] || '';
  const role = user?.role ? fr.menu.roles[user.role] : null;
  const school = user?.schoolName?.trim() || null;
  const roleLine = [role, school].filter(Boolean).join(' · ');

  // À brancher sur la file de synchronisation quand le mode hors ligne (SQLite) sera réalisé.
  const outbox = useOutboxCounts();
  const pendingSync = outbox.questions + outbox.actions;

  const items: MenuItem[] = [
    { key: 'home', label: fr.menu.home, icon: 'home-outline', href: routes.home, active: pathname === '/home' },
    { key: 'spaces', label: fr.menu.spaces, icon: 'folder-open-outline', href: routes.spaces, active: pathname.startsWith('/spaces') },
    { key: 'conversations', label: fr.menu.conversations, icon: 'chatbubbles-outline', href: routes.conversations, active: pathname.startsWith('/conversations') },
    { key: 'history', label: fr.menu.history, icon: 'time-outline', href: routes.history, active: false },
    { key: 'profile', label: fr.menu.profile, icon: 'person-outline', href: routes.profile, active: false },
    {
      key: 'offline',
      label: fr.menu.offline,
      icon: 'cloud-offline-outline',
      href: routes.offlineSync,
      active: false,
      badge: pendingSync > 0 ? fr.menu.pending(pendingSync) : undefined,
    },
    { key: 'settings', label: fr.menu.settings, icon: 'settings-outline', href: routes.settings, active: false },
    { key: 'about', label: fr.menu.about, icon: 'information-circle-outline', href: routes.about, active: false },
  ];

  const arItem: MenuItem = {
    key: 'ar',
    label: fr.menu.ar,
    icon: 'scan-outline',
    href: routes.assistanceAR,
    active: false,
    disabledLabel: fr.menu.soon,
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
    version: Constants.expoConfig?.version ?? '',
  };
}