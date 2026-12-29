import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

export function OfflineBanner({ draft = false }: { draft?: boolean }) {
  return (
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="cloud-offline-outline" size={16} color={colors.textSecondary} />
      <AppText variant="caption" style={styles.text}>
        {draft ? fr.chat.offlineNewBanner : fr.chat.offlineBanner}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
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