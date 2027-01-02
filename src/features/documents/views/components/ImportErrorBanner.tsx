import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { MAX_FILE_SIZE_MB } from '../../config/importRules';
import type { ImportErrorKind } from '../../models/import.types';
import { ActionButton } from './ActionButton';

type Props = {
  kind: ImportErrorKind;
  actionLabel?: string;
  onAction?: () => void;
};

export function ImportErrorBanner({ kind, actionLabel, onAction }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const message = t.documents.importScreen.errors[kind].replace('{size}', String(MAX_FILE_SIZE_MB));

  return (
    <View style={styles.box} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <View style={styles.row}>
        <Ionicons name="alert-circle" size={22} color={colors.status.danger.text} />
        <AppText variant="caption" style={styles.message}>
          {message}
        </AppText>
      </View>
      {actionLabel && onAction ? <ActionButton label={actionLabel} variant="text" onPress={onAction} /> : null}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  box: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.status.danger.background,
    borderLeftWidth: 4,
    borderLeftColor: colors.status.danger.text,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  message: { flex: 1, color: colors.status.danger.text },
});
