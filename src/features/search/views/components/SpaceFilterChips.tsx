import { fr } from '@/i18n';
import type { Space } from '@/features/spaces';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

type Props = { spaces: Space[]; value: string | null; onChange: (spaceId: string | null) => void };

// Filtre par espace : « Tous les espaces » par défaut.
export function SpaceFilterChips({ spaces, value, onChange }: Props) {
  const options: { id: string | null; label: string }[] = [
    { id: null, label: fr.search.filterAll },
    ...spaces.map((space) => ({ id: space.id, label: space.name })),
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id ?? 'all'}
            onPress={() => onChange(option.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <AppText style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  chip: {
    maxWidth: 200,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.proof, borderColor: colors.proof },
  label: { fontSize: 13, color: colors.textPrimary },
  labelSelected: { fontWeight: '600' },
});
