import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { StyleSheet, View } from 'react-native';
import { dayLabel } from '../../utils/groupByDate';

// Petite pastille centrée : « Aujourd'hui », « Hier » ou « 22 décembre 2026 ».
export function DayDivider({ iso }: { iso: string }) {
  const label = dayLabel(iso);
  const text = 'key' in label ? fr.chat.sections[label.key] : label.date;
  return (
    <View style={styles.row} accessibilityRole="header">
      <View style={styles.pill}>
        <AppText variant="caption" style={styles.text}>
          {text}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', marginBottom: spacing.md },
  pill: { backgroundColor: colors.surfaceTint, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 4 },
  text: { color: colors.textSecondary, fontWeight: '600', fontSize: 12 },
});