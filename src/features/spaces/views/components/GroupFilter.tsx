import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

type Props = {
  groups: { name: string; count: number }[];
  value: string | null;
  onChange: (group: string | null) => void;
};

// « Mes groupes » : chaque groupe de l'utilisateur, avec son nombre d'espaces. Un appui filtre la liste.
export function GroupFilter({ groups, value, onChange }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.container}>
      <AppText variant="caption" accessibilityRole="header" style={styles.title}>
        {t.groups.mine}
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Chip label={t.groups.all} selected={value === null} onPress={() => onChange(null)} />
        {groups.map((group) => (
          <Chip
            key={group.name}
            label={`${group.name} · ${group.count}`}
            accessibilityLabel={`${group.name}, ${t.spaces.subtitle(group.count)}`}
            icon
            selected={value === group.name}
            onPress={() => onChange(value === group.name ? null : group.name)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function Chip({
  label,
  accessibilityLabel,
  icon = false,
  selected,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  icon?: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
    >
      {icon ? (
        <Ionicons name="people-outline" size={16} color={selected ? colors.onAccent : colors.primaryText} />
      ) : null}
      <AppText style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { gap: spacing.xs, marginBottom: spacing.md, marginHorizontal: -spacing.md },
  title: { textAlign: 'left', paddingHorizontal: spacing.md, color: colors.textSecondary, fontWeight: '700' },
  row: { gap: spacing.sm, paddingHorizontal: spacing.md },
  chip: {
    minHeight: 44,
    maxWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  pressed: { opacity: 0.85 },
  label: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  labelSelected: { color: colors.onAccent },
});
