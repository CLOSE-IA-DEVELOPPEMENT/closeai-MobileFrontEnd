import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

// « Réponses limitées à : Tous mes espaces ▾ » : ouvre le choix de l'espace.
export function ScopeChip({ spaceName, onPress }: { spaceName: string | null; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={fr.chat.scope(spaceName ?? fr.chat.allSpaces)}
      accessibilityHint={fr.chat.scopeHint}
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
    >
      <AppText variant="caption" numberOfLines={1} style={styles.text}>
        {fr.chat.scope(spaceName ?? fr.chat.allSpaces)}
      </AppText>
      <Ionicons name="chevron-down" size={16} color={colors.info} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
