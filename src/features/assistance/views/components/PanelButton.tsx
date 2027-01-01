import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

type Props = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  // action = orange, proof = jaune (preuve), plain = contour.
  tone?: 'action' | 'proof' | 'plain';
  loading?: boolean;
  disabled?: boolean;
};

export function PanelButton({ label, icon, onPress, tone = 'plain', loading = false, disabled = false }: Props) {
  const inactive = loading || disabled;
  const color = tone === 'plain' ? colors.primary : colors.onAccent;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.button, styles[tone], pressed && styles.pressed, inactive && styles.inactive]}
    >
      {loading ? <ActivityIndicator size="small" color={color} /> : <Ionicons name={icon} size={18} color={color} />}
      <AppText style={[styles.label, { color }]} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexGrow: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  action: { backgroundColor: colors.accent, borderColor: colors.accent },
  proof: { backgroundColor: colors.proof, borderColor: colors.proof },
  plain: { backgroundColor: colors.white, borderColor: colors.primary },
  pressed: { opacity: 0.85 },
  inactive: { opacity: 0.55 },
  label: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
});
