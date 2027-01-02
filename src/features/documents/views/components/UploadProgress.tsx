import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useThemedStyles, type ThemeColors } from '@/themes';
import { StyleSheet, View } from 'react-native';

export function UploadProgress({ progress }: { progress: number }) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const percent = Math.round(Math.min(Math.max(progress, 0), 1) * 100);
  const label = t.documents.importScreen.sending;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
    >
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
      <AppText variant="caption" style={styles.text}>
        {label} {percent} %
      </AppText>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { gap: spacing.sm },
  track: { height: 10, borderRadius: radius.pill, backgroundColor: colors.peach, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.accent },
  text: { textAlign: 'center' },
});
