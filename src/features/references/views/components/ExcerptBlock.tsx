import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { palette, radius, spacing, useThemedStyles, type ThemeColors } from '@/themes';
import { StyleSheet, View } from 'react-native';


export function ExcerptBlock({ text }: { text: string }) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.block}>
      <AppText variant="caption" accessibilityRole="header" style={styles.label}>
        {t.references.excerpt}
      </AppText>
      <AppText selectable style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  block: {
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.shapes.jauneSoft,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: palette.jaune,
  },
  label: { fontWeight: '600', color: colors.textSecondary, textAlign: 'left' },
  text: { fontSize: 15, lineHeight: 23, color: colors.textPrimary, textAlign: 'left' },
});
