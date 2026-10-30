import { colors, radius, spacing } from '@/themes';
import { StyleSheet, View, ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export function Card({ children, style, ...rest }: ViewProps) {
  return (
    <View style={[styles.card, style]} {...rest}>
      <View style={styles.background} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="cardGradient" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.white} />
              <Stop offset="1" stopColor={colors.surfaceTint} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#cardGradient)" />
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  background: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.lg - 1,
    overflow: 'hidden',
  },
});