import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';

const ACTION_WIDTH = 96;
const OPEN_THRESHOLD = 48;

type Props = { children: ReactNode; onDelete: () => void };

// Balayage vers la gauche : révèle « Supprimer » (rouge). Sans bibliothèque de gestes :
// uniquement PanResponder et Animated de React Native.
export function SwipeableRow({ children, onDelete }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const x = useRef(new Animated.Value(0)).current;
  const offset = useRef(0);
  const open = useRef(false);

  const settle = (toOpen: boolean) => {
    open.current = toOpen;
    offset.current = toOpen ? -ACTION_WIDTH : 0;
    Animated.spring(x, { toValue: offset.current, useNativeDriver: true, bounciness: 0 }).start();
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Geste surtout horizontal : le défilement vertical de la liste reste libre.
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          x.setValue(Math.max(-ACTION_WIDTH * 1.2, Math.min(0, offset.current + g.dx)));
        },
        onPanResponderRelease: (_, g) => {
          const final = offset.current + g.dx;
          settle(final < -OPEN_THRESHOLD || g.vx < -0.6);
        },
        onPanResponderTerminate: () => settle(open.current),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [x],
  );

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[styles.action, { opacity: x.interpolate({ inputRange: [-12, 0], outputRange: [1, 0], extrapolate: 'clamp' }) }]}
        pointerEvents="box-none"
      >
        <Pressable
          onPress={() => {
            settle(false);
            onDelete();
          }}
          accessibilityRole="button"
          accessibilityLabel={t.chat.deleteConfirm}
          style={styles.button}
        >
          <Ionicons name="trash-outline" size={22} color={colors.white} />
          <AppText variant="caption" style={styles.label}>
            {t.chat.deleteConfirm}
          </AppText>
        </Pressable>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap: { borderRadius: radius.md, overflow: 'hidden' },
  action: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.danger,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  button: { width: ACTION_WIDTH, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { color: colors.white, fontWeight: '700' },
});
