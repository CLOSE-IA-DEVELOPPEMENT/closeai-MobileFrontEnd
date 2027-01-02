import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

type Variant = 'primary' | 'secondary' | 'text';
type IconName = keyof typeof Ionicons.glyphMap;

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
};

export function ActionButton({ label, onPress, variant = 'primary', icon, loading = false, disabled = false }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const inactive = disabled || loading;
  const textColor = variant === 'primary' ? colors.white : variant === 'secondary' ? colors.primaryText : colors.link;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.base, styles[variant], pressed && styles.pressed, inactive && styles.inactive]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : icon ? (
          <Ionicons name={icon} size={20} color={textColor} />
        ) : null}
        <AppText variant="button" style={{ color: textColor }}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  base: {
    width: '100%',
    minHeight: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primaryText },
  text: { minHeight: 44 },
  pressed: { opacity: 0.85 },
  inactive: { opacity: 0.6 },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
