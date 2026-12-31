import type { ConnectionStatus } from '@/features/connection';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { useColors } from '@/themes';
import { StyleSheet, View } from 'react-native';

// Pastille « En ligne » / « Hors ligne » : toujours un mot en plus de la couleur.
export function ConnectionPill({ status }: { status: ConnectionStatus }) {
  const t = useStrings();
  const colors = useColors();
  const label = { stable: t.offline.statusOnline, unstable: t.offline.statusUnstable, offline: t.offline.statusOffline }[status];
  const color = colors.connection[status];
  return (
    <View style={[styles.pill, { backgroundColor: `${color}22` }]} accessible accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <AppText variant="caption" style={[styles.text, { color }]}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  text: { fontWeight: '700', fontSize: 12 },
});
