import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, palette, radius, spacing } from '@/themes';
import { StyleSheet, View } from 'react-native';


export function ExcerptBlock({ text }: { text: string }) {
  return (
    <View style={styles.block}>
      <AppText variant="caption" accessibilityRole="header" style={styles.label}>
        {fr.references.excerpt}
      </AppText>
      <AppText selectable style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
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