import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

export function ProcessingBanner({ count }: { count: number }) {
  return (
    <View style={styles.banner} accessibilityLiveRegion="polite">
      <Ionicons name="sync" size={18} color={colors.info} />
      <AppText variant="caption" style={styles.text}>
        {fr.spaces.processingBanner(count)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.infoSurface,
  },
  text: { color: colors.info, fontWeight: '500' },
});
