import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { useColors } from '@/themes';
import { StyleSheet, View } from 'react-native';
import type { ConnectionStatus } from '../../models/connection.type';

// Pastille « Connexion stable / instable » ou « Hors ligne » : point de couleur + texte.
export function ConnectionBadge({ status }: { status: ConnectionStatus }) {
  const t = useStrings();
  const colors = useColors();
  const tone = { stable: colors.status.success, unstable: colors.status.progress, offline: colors.status.danger }[status];
  const label = t.connection[status];
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]} accessible accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: colors.connection[status] }]} />
      <AppText variant="caption" style={{ color: tone.text, fontWeight: '600' }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
