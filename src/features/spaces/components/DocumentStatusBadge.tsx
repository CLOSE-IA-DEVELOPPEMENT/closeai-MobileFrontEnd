import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { StyleSheet, View } from 'react-native';
import type { DocumentStatus } from '../types';

const STATUS_COLORS: Record<DocumentStatus, { background: string; foreground: string }> = {
  available: { background: colors.successSurface, foreground: colors.success },
  indexing: { background: colors.infoSurface, foreground: colors.info },
  ocr: { background: colors.infoSurface, foreground: colors.info },
  pending: { background: colors.neutralSurface, foreground: colors.neutral },
  error: { background: colors.dangerSurface, foreground: colors.danger },
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const palette = STATUS_COLORS[status];
  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <View style={[styles.dot, { backgroundColor: palette.foreground }]} />
      <AppText style={[styles.text, { color: palette.foreground }]}>
        {fr.spaces.status[status]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 999,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 12, fontWeight: '500' },
});
