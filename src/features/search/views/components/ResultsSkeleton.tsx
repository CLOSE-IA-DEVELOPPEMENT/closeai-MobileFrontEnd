import { useStrings } from '@/i18n';
import { radius, spacing, useReduceMotion, useThemedStyles, type ThemeColors } from '@/themes';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

// Cartes grises qui pulsent pendant le chargement des résultats.
export function ResultsSkeleton() {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const reduce = useReduceMotion();
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduce]);

  return (
    <View style={styles.list} accessible accessibilityLabel={t.filters.loadingResults} accessibilityLiveRegion="polite">
      {[0, 1, 2, 3].map((i) => (
        <Animated.View key={i} style={[styles.card, { opacity: reduce ? 0.8 : pulse }]}>
          <View style={styles.icon} />
          <View style={styles.lines}>
            <View style={[styles.line, { width: '70%' }]} />
            <View style={[styles.line, { width: '95%' }]} />
            <View style={[styles.line, { width: '45%' }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    list: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.md },
    card: { flexDirection: 'row', gap: spacing.sm + 4, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.neutralSurface },
    lines: { flex: 1, gap: 8, justifyContent: 'center' },
    line: { height: 10, borderRadius: 5, backgroundColor: colors.neutralSurface },
  });
