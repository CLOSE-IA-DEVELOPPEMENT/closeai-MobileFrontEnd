import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

// « Réponses limitées à : Tous mes espaces ▾ » : ouvre le choix de l'espace.
export function ScopeChip({ spaceName, onPress }: { spaceName: string | null; onPress: () => void }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.chat.scope(spaceName ?? t.chat.allSpaces)}
      accessibilityHint={t.chat.scopeHint}
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
    >
      <AppText variant="caption" numberOfLines={1} style={styles.text}>
        {t.chat.scope(spaceName ?? t.chat.allSpaces)}
      </AppText>
      <Ionicons name="chevron-down" size={16} color={colors.info} />
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  chip: {
    alignSelf: 'center',
    maxWidth: '92%',
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.peach,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  pressed: { opacity: 0.85 },
  text: { flexShrink: 1, color: colors.info, fontWeight: '600' },
});
