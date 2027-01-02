import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

export function OfflineBanner({ draft = false }: { draft?: boolean }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="cloud-offline-outline" size={16} color={colors.textSecondary} />
      <AppText variant="caption" style={styles.text}>
        {draft ? t.chat.offlineNewBanner : t.chat.offlineBanner}
      </AppText>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceTint,
    paddingVertical: 8,
  },
  text: { color: colors.textSecondary, fontWeight: '600' },
});
