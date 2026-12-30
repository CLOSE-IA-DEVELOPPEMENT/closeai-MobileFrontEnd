import { useAuth } from '@/features/auth';
import { useConnectionStatus } from '@/features/connection';
import { getInitials } from '@/features/menu/utils/initials';
import { useLastSyncAt } from '@/features/offline/viewmodels/useOffline';
import { useDialog } from '@/shared/dialogs/DialogProvider';
import { useStrings } from '@/i18n';
import { capitalize, formatWhen } from '@/shared/utils/dates';
import { Platform } from 'react-native';

// « Infinix Hot 30 · Android 13 » : modèle et système de l'appareil, sans module natif supplémentaire.
export function describeDevice(unknown: string): string {
  const constants = Platform.constants as unknown as Record<string, unknown>;
  if (Platform.OS === 'android') {
    const brand = typeof constants.Brand === 'string' ? constants.Brand : '';
    const model = typeof constants.Model === 'string' ? constants.Model : '';
    const release = typeof constants.Release === 'string' ? constants.Release : '';
    const name =
      model && brand && !model.toLowerCase().startsWith(brand.toLowerCase())
        ? `${brand[0].toUpperCase()}${brand.slice(1)} ${model}`
        : model || brand;
    return [name || unknown, release ? `Android ${release}` : 'Android'].join(' · ');
  }
  const version = typeof constants.osVersion === 'string' ? constants.osVersion : '';
  return [unknown, `${Platform.OS === 'ios' ? 'iOS' : Platform.OS}${version ? ` ${version}` : ''}`].join(' · ');
}

export function useProfileViewModel() {
  const t = useStrings();
  const { user, lastLoginAt, signOut } = useAuth();
  const connection = useConnectionStatus();
  const lastSyncAt = useLastSyncAt();
  const { confirm } = useDialog();

  const name = user?.name?.trim() || user?.email.split('@')[0] || '';
  const role = user?.role ? t.menu.roles[user.role] : null;
  const groups = user?.groups ?? [];
  const school = user?.schoolName?.trim() || null;

  const requestSignOut = async () => {
    const accepted = await confirm({
      icon: 'log-out-outline',
      danger: true,
      title: t.profile.signOutTitle,
      message: t.profile.signOutMessage,
      confirmLabel: t.profile.signOut,
      cancelLabel: t.profile.cancel,
    });
    if (accepted) signOut();
  };

  return {
    name,
    email: user?.email ?? '',
    photo: user?.photo ?? null,
    initials: getInitials(name),
    role,
    school,
    schoolLine: t.profile.schoolLine(role ?? '', groups.length ? groups.join(', ') : null),
    lastLogin: lastLoginAt ? capitalize(formatWhen(lastLoginAt)) : '—',
    device: describeDevice(t.profile.unknownDevice),
    lastSync: lastSyncAt ? t.profile.lastSync(formatWhen(lastSyncAt)) : t.profile.neverSynced,
    connection,
    requestSignOut,
  };
}
