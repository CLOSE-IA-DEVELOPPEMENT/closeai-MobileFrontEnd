import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { GoogleLogo } from './GoogleLogo';

type Props = {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

export function GoogleSignInButton({ onPress, loading = false, disabled = false }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={t.login.googleButton}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, inactive && styles.inactive]}
    >
      <View style={styles.content}>
        {loading ? <ActivityIndicator color={colors.primaryText} /> : <GoogleLogo size={20} />}
        <AppText variant="button" style={styles.label}>
          {t.login.googleButton}
        </AppText>
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  button: {
    width: '100%',
    minHeight: 56,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  pressed: { backgroundColor: colors.background },
  label: { color: colors.primaryText },
  inactive: { opacity: 0.75 },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
});
