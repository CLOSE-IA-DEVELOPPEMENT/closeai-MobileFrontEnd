import { type ConnectionStatus } from '@/features/connection';
import { useStrings } from '@/i18n';
import { RoundButton, ScreenHeader } from '@/shared/ui';
import { useThemedStyles, type ThemeColors } from '@/themes';
import { StyleSheet, View } from 'react-native';
import { UserAvatar } from './UserAvatar';

type Props = {
  initials: string;
  photo: string | null;
  connection: ConnectionStatus;
  onMenu: () => void;
  onCamera: () => void;
  onNotifications: () => void;
  onProfile: () => void;
  unreadNotifications?: number;
};

// En-tête de l'accueil : menu, appareil photo, notifications, avatar avec statut de connexion.
export function HomeHeader({ initials, photo, connection, onMenu, onCamera, onNotifications, onProfile, unreadNotifications = 0 }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <ScreenHeader
      title={t.brand.name + ' ' + t.brand.accent}
      compact
      onMenu={onMenu}
      menuLabel={t.home.menu}
      right={
        <View style={styles.actions}>
          <RoundButton icon="camera-outline" label={t.home.camera} onPress={onCamera} />
          <RoundButton icon="notifications-outline" label={t.home.notifications} onPress={onNotifications} badge={unreadNotifications} />
          <UserAvatar
            initials={initials}
            photo={photo}
            status={connection}
            label={`${t.home.profile}. ${t.connection[connection]}`}
            onPress={onProfile}
          />
        </View>
      }
    />
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.band },
});
