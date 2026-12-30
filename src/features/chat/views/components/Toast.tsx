import { AppText } from '@/shared/ui';
import { radius, spacing, useThemedStyles, type ThemeColors } from '@/themes';
import { StyleSheet, View } from 'react-native';

// Message bref en bas de l'écran (lecteurs d'écran : annoncé comme une mise à jour polie).
export function Toast({ message, bottom }: { message: string | null; bottom: number }) {
  const styles = useThemedStyles(makeStyles);
  if (!message) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom }]} accessibilityLiveRegion="polite">
      <View style={styles.toast}>
        <AppText variant="caption" style={styles.text}>
          {message}
        </AppText>
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.lg },
  toast: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  text: { color: colors.white },
});
