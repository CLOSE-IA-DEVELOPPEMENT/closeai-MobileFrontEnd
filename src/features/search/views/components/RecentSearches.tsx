import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = { items: string[]; onSelect: (query: string) => void; onClear: () => void };

export function RecentSearches({ items, onSelect, onClear }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  if (items.length === 0) return null;
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText variant="caption" style={styles.title}>{t.search.recent}</AppText>
        <Pressable onPress={onClear} accessibilityRole="button" accessibilityLabel={t.search.clearRecent}>
          <AppText variant="caption" style={styles.clear}>{t.search.clearRecent}</AppText>
        </Pressable>
      </View>
      {items.map((item) => (
        <Pressable
          key={item}
          onPress={() => onSelect(item)}
          accessibilityRole="button"
          accessibilityLabel={item}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Ionicons name="time-outline" size={18} color={colors.textSecondary} />
          <AppText style={styles.item} numberOfLines={1}>{item}</AppText>
        </Pressable>
      ))}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  title: { fontWeight: '600', color: colors.textSecondary },
  clear: { color: colors.primaryText, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  pressed: { opacity: 0.7 },
  item: { flex: 1, fontSize: 15, color: colors.textPrimary },
});
