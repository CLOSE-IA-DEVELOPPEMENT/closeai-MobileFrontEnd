import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing, statusColors } from '@/themes';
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
  const canRetry = kind === 'network' || kind === 'unknown';

  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={styles.iconBox}>
        <Ionicons name={ICONS[kind]} size={32} color={statusColors.danger.text} />
      </View>
      <AppText variant="body" style={styles.message}>
        {fr.viewer.errors[kind]}
      </AppText>
      <Pressable
        onPress={canRetry ? onRetry : onBack}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <AppText variant="button" style={styles.buttonText}>
          {canRetry ? fr.viewer.retry : fr.viewer.back}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: statusColors.danger.background,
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