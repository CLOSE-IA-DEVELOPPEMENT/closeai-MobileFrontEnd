import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, palette, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Line, Polygon } from 'react-native-svg';
import type { EquipmentStep } from '../../models/assistance.type';
import { placeCard, type Anchor, type Size } from '../../utils/anchor';

type Props = {
  anchor: Anchor;
  view: Size;
  equipmentName: string;
  step: EquipmentStep | null;
  stepIndex: number;
  stepCount: number;
};

const CARD_WIDTH = 230;

// Repère posé sur l'image de la caméra : contour du QR code, trait, et carte de l'étape qui suit l'objet.
export function ArMarker({ anchor, view, equipmentName, step, stepIndex, stepCount }: Props) {
  const t = useStrings();
  const [cardHeight, setCardHeight] = useState(110);
  const place = placeCard(anchor, { width: CARD_WIDTH, height: cardHeight }, view);

  const [position] = useState(() => new Animated.ValueXY({ x: place.x, y: place.y }));
  const [scale] = useState(() => new Animated.Value(place.scale));

  // Petit lissage : sans lui, la carte tremble avec les mesures de la caméra.
  useEffect(() => {
    const config = { duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true };
    const move = Animated.parallel([
      Animated.timing(position, { ...config, toValue: { x: place.x, y: place.y } }),
      Animated.timing(scale, { ...config, toValue: place.scale }),
    ]);
    move.start();
    return () => move.stop();
  }, [position, scale, place.x, place.y, place.scale]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={view.width} height={view.height}>
        <Line
          x1={anchor.center.x}
          y1={anchor.center.y}
          x2={place.x + CARD_WIDTH / 2}
          y2={place.y + cardHeight / 2}
          stroke={palette.jaune}
          strokeWidth={3}
        />
        <Polygon
          points={anchor.corners.map((corner) => `${corner.x},${corner.y}`).join(' ')}
          fill="rgba(251, 192, 45, 0.18)"
          stroke={palette.jaune}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </Svg>

      <Animated.View
        onLayout={(event) => setCardHeight(Math.round(event.nativeEvent.layout.height))}
        style={[styles.card, { transform: [{ translateX: position.x }, { translateY: position.y }, { scale }] }]}
      >
        <AppText style={styles.equipment} numberOfLines={1}>
          {equipmentName}
        </AppText>
        {step ? (
          <>
            <View style={styles.row}>
              <View style={styles.badge}>
                <AppText style={styles.badgeText}>{t.assistance.stepShort(stepIndex + 1, stepCount)}</AppText>
              </View>
              <AppText style={styles.title} numberOfLines={2}>
                {step.title}
              </AppText>
            </View>
            <AppText style={styles.instruction} numberOfLines={3}>
              {step.instruction}
            </AppText>
            {step.warning ? (
              <View style={styles.warning}>
                <Ionicons name="warning" size={15} color={colors.danger} />
                <AppText style={styles.warningText} numberOfLines={2}>
                  {step.warning}
                </AppText>
              </View>
            ) : null}
          </>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CARD_WIDTH,
    gap: 6,
    padding: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.proof,
    backgroundColor: 'rgba(255, 253, 248, 0.95)',
  },
  equipment: { fontSize: 11, fontWeight: '600', textAlign: 'left', color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.primary },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.white },
  title: { flex: 1, fontSize: 14, fontWeight: '700', textAlign: 'left', color: colors.primary },
  instruction: { fontSize: 12, lineHeight: 17, textAlign: 'left', color: colors.textPrimary },
  warning: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  warningText: { flex: 1, fontSize: 12, lineHeight: 16, fontWeight: '600', textAlign: 'left', color: colors.danger },
});
