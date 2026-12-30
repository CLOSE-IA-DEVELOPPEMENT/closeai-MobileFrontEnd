import { useStrings } from '@/i18n';
import { AppText, ContentStateScreen } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { DocumentFileErrorKind } from '../../models/documentFile.types';

type Props = { kind: DocumentFileErrorKind; onRetry: () => void; onBack: () => void };

const ICONS: Record<DocumentFileErrorKind, keyof typeof Ionicons.glyphMap> = {
  network: 'cloud-offline-outline',
  forbidden: 'lock-closed-outline',
  not_found: 'document-outline',
  too_large: 'scale-outline',
  unknown: 'alert-circle-outline',
};

// Document impossible à afficher. « Réessayer » n'a de sens que pour une coupure ou une erreur passagère.
export function DocumentErrorState({ kind, onRetry, onBack }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const canRetry = kind === 'network' || kind === 'unknown';
  if (kind === 'not_found' || kind === 'forbidden') {
    return <ContentStateScreen kind={kind === 'not_found' ? 'notFound' : 'forbidden'} onBack={onBack} />;
  }

  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={styles.iconBox}>
        <Ionicons name={ICONS[kind]} size={32} color={colors.status.danger.text} />
      </View>
      <AppText variant="body" style={styles.message}>
        {t.viewer.errors[kind]}
      </AppText>
      <Pressable
        onPress={canRetry ? onRetry : onBack}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <AppText variant="button" style={styles.buttonText}>
          {canRetry ? t.viewer.retry : t.viewer.back}
        </AppText>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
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
  pressed: { opacity: 0.9 },
  buttonText: { color: colors.onAccent, fontWeight: '700' },
});
