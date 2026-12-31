import { useStrings } from '@/i18n';
import { useThemedStyles, type ThemeColors } from '@/themes';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

// Trois points orange avant l'arrivée du premier texte.
export function StreamingDots() {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const values = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current;
  useEffect(() => {
    const loops = values.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 150),
          Animated.timing(value, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(value, { toValue: 0.3, duration: 350, useNativeDriver: true }),
          Animated.delay((2 - index) * 150),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [values]);

  return (
    <View style={styles.row} accessibilityLabel={t.chat.generating} accessibilityLiveRegion="polite">
      {values.map((opacity, index) => (
        <Animated.View key={index} style={[styles.dot, { opacity }]} />
      ))}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, paddingVertical: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
});
