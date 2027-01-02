import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { SpacesErrorKind } from '../../models/space.type';

export function SpacesErrorBanner({ kind }: { kind: SpacesErrorKind }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle" size={18} color={colors.status.danger.text} />
      <AppText variant="caption" style={styles.bannerText}>
        {t.spaces.errors[kind]}
      </AppText>
    </View>
  );
}

export function SpacesErrorState({
  kind,
  onRetry,
}: {
  kind: SpacesErrorKind;
  onRetry: () => void;
}) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={styles.iconBox}>
        <Ionicons
          name={kind === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
          size={32}
          color={colors.status.danger.text}
        />
      </View>
      <AppText variant="body" style={styles.message}>
        {t.spaces.errors[kind]}
      </AppText>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel={t.spaces.retry}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <AppText variant="button" style={styles.buttonText}>
          {t.spaces.retry}
        </AppText>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.status.danger.background,
    borderLeftWidth: 4,
    borderLeftColor: colors.status.danger.text,
  },
  bannerText: { flex: 1, color: colors.status.danger.text },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.status.danger.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { textAlign: 'center', color: colors.textSecondary },
  button: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: { opacity: 0.9 },
  buttonText: { color: colors.onAccent, fontWeight: '700' },
});
