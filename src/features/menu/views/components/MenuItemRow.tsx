import { AppText } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { MenuItem } from '../../models/menu.types';

type Props = { item: MenuItem; onPress: (item: MenuItem) => void };

export function MenuItemRow({ item, onPress }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const disabled = Boolean(item.disabledLabel);
  const iconColor = item.active ? colors.primaryText : colors.iconInactive;

  return (
    <Pressable
      onPress={() => onPress(item)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={item.badge ? `${item.label}, ${item.badge}` : item.label}
      accessibilityHint={item.disabledLabel}
      accessibilityState={{ selected: item.active, disabled }}
      style={({ pressed }) => [styles.row, item.active && styles.active, pressed && !disabled && styles.pressed]}
    >
      <Ionicons name={item.icon} size={22} color={disabled ? colors.iconInactive : iconColor} />
      <AppText
        style={[styles.label, item.active && styles.labelActive, disabled && styles.labelDisabled]}
        numberOfLines={2}
      >
        {item.label}
      </AppText>
      {item.badge ? (
        <View style={styles.badge}>
          <AppText variant="caption" style={styles.badgeText}>
            {item.badge}
          </AppText>
        </View>
      ) : null}
      {item.disabledLabel ? (
        <View style={styles.soon}>
          <AppText variant="caption" style={styles.soonText}>
            {item.disabledLabel}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
  },
  active: { backgroundColor: colors.peach, borderLeftColor: colors.accent },
  pressed: { backgroundColor: colors.border },
  label: { flex: 1, fontSize: 15, fontWeight: '500', color: colors.textPrimary, textAlign: 'left' },
  labelActive: { color: colors.primaryText, fontWeight: '700' },
  labelDisabled: { color: colors.textMuted },
  badge: { backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: colors.onAccent, fontWeight: '700' },
  soon: { backgroundColor: colors.neutralSurface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  soonText: { color: colors.neutral, fontWeight: '600' },
});
