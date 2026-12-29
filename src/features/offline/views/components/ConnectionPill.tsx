import { fr } from '@/i18n';
import type { ConnectionStatus } from '@/features/connection';
import { AppText } from '@/shared/ui';
import { connectionColors } from '@/themes';
import { StyleSheet, View } from 'react-native';

const LABEL: Record<ConnectionStatus, string> = {
  stable: fr.offline.statusOnline,
  unstable: fr.offline.statusUnstable,
  offline: fr.offline.statusOffline,
};

// Pastille « En ligne » / « Hors ligne » : toujours un mot en plus de la couleur.
export function ConnectionPill({ status }: { status: ConnectionStatus }) {
  const color = connectionColors[status];
  return (
    <View style={[styles.pill, { backgroundColor: `${color}22` }]} accessible accessibilityLabel={LABEL[status]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <AppText variant="caption" style={[styles.text, { color }]}>
        {LABEL[status]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  text: { fontWeight: '700', fontSize: 12 },
});
