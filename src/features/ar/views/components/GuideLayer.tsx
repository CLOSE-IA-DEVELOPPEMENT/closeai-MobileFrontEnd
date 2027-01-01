import { BottomSheet, SheetRow } from '@/features/chat/views/components/BottomSheet';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import type { ArSession } from '../../viewmodels/useArSession';
import { useHeading } from '../../viewmodels/useHeading';
import { bearingBetween, distanceBetween, relativeAngle, roundDistance, screenX } from '../../utils/geo';
import { OVERLAY, OverlayButton, OverlayPanel } from './ArOverlay';

const FIELD_OF_VIEW = 60; // champ de vision horizontal de la caméra, en degrés
const ARRIVED_M = 3;
const MAX_LABELS = 5;
const NEARBY_M = 90;

type Props = { session: ArSession; onScanCode: () => void };

// Mode « Guide » : étiquettes flottantes des lieux selon la boussole, et flèche vers la destination.
export function GuideLayer({ session, onScanCode }: Props) {
  const t = useStrings();
  const { places, demo, position, destination, setDestination } = session;
  const heading = useHeading(true);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [picker, setPicker] = useState(false);
  const onLayout = (event: LayoutChangeEvent) => setSize({ w: event.nativeEvent.layout.width, h: event.nativeEvent.layout.height });

  const ordered = useMemo(
    () => [...places].sort((a, b) => a.floor - b.floor || a.name.localeCompare(b.name)),
    [places],
  );

  const current = heading.status === 'ready' ? heading.heading : null;

  // Étiquettes : lieux proches dans le champ de la caméra.
  const labels = useMemo(() => {
    if (!position || current === null || size.w === 0) return [];
    return places
      .filter((place) => place.id !== position.id)
      .map((place) => ({ place, distance: distanceBetween(position, place), bearing: bearingBetween(position, place) }))
      .filter((item) => item.distance <= NEARBY_M || item.place.id === destination?.id)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 12)
      .map((item) => ({ ...item, x: screenX(relativeAngle(item.bearing, current), FIELD_OF_VIEW, size.w) }))
      .filter((item): item is typeof item & { x: number } => item.x !== null)
      .slice(0, MAX_LABELS);
  }, [places, position, current, size.w, destination?.id]);

  if (!position) {
    return (
      <View style={styles.bottomWrap}>
        <OverlayPanel>
          <Ionicons name="qr-code-outline" size={30} color={OVERLAY.accent} />
          <AppText style={styles.text}>{t.ar.guide.needPosition}</AppText>
          <OverlayButton label={t.ar.guide.scanCode} icon="scan-outline" onPress={onScanCode} />
          {demo ? <AppText variant="caption" style={styles.muted}>{t.ar.guide.demoNote}</AppText> : null}
        </OverlayPanel>
      </View>
    );
  }

  const floorDiff = destination ? destination.floor - position.floor : 0;
  const distance = destination ? distanceBetween(position, destination) : 0;
  const rel = destination && current !== null ? relativeAngle(bearingBetween(position, destination), current) : 0;
  const arrived = destination !== null && distance < ARRIVED_M && floorDiff === 0;

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="box-none">
      <View style={styles.top} pointerEvents="box-none">
        <OverlayPanel style={styles.fromPanel}>
          <Ionicons name="location" size={16} color={OVERLAY.accent} />
          <AppText variant="caption" style={styles.fromText} numberOfLines={1}>
            {t.ar.guide.from(position.name)}
          </AppText>
        </OverlayPanel>
      </View>

      {labels.map(({ place, distance: meters, x }, index) => {
        const target = place.id === destination?.id;
        const y = size.h * 0.3 - (place.floor - position.floor) * 46 + (index % 3) * 40;
        return (
          <View key={place.id} pointerEvents="none" style={[styles.label, { left: Math.max(8, Math.min(size.w - 8, x)), top: Math.max(70, y) }]}>
            <View style={[styles.labelBox, target && styles.labelTarget]}>
              <AppText variant="caption" style={[styles.labelName, target && styles.labelNameTarget]} numberOfLines={1}>
                {place.name}
              </AppText>
              <AppText variant="caption" style={[styles.labelDistance, target && styles.labelNameTarget]}>
                {t.ar.guide.meters(roundDistance(meters))}
              </AppText>
            </View>
            <View style={[styles.labelPin, target && styles.labelPinTarget]} />
          </View>
        );
      })}

      <View style={styles.bottomWrap} pointerEvents="box-none">
        <OverlayPanel>
          {heading.status === 'need_permission' ? (
            <>
              <AppText style={styles.text}>{t.ar.guide.locationNeeded}</AppText>
              <OverlayButton label={t.ar.guide.allowLocation} icon="compass-outline" onPress={heading.request} />
            </>
          ) : heading.status === 'unavailable' ? (
            <AppText style={styles.text}>{t.ar.guide.compassMissing}</AppText>
          ) : destination ? (
            arrived ? (
              <View style={styles.centered}>
                <Ionicons name="checkmark-circle" size={44} color={OVERLAY.success} />
                <AppText variant="title" style={styles.text}>
                  {t.ar.guide.arrived}
                </AppText>
              </View>
            ) : (
              <View style={styles.navRow}>
                <View style={styles.arrowWrap} accessible accessibilityLabel={`${destination.name}, ${t.ar.guide.meters(roundDistance(distance))}`}>
                  <Ionicons name="arrow-up" size={54} color={OVERLAY.accent} style={{ transform: [{ rotate: `${rel}deg` }] }} />
                </View>
                <View style={styles.flex}>
                  <AppText style={styles.destName} numberOfLines={2}>
                    {destination.name}
                  </AppText>
                  <AppText variant="title" style={styles.distance}>
                    {t.ar.guide.meters(roundDistance(distance))}
                  </AppText>
                  {floorDiff !== 0 ? (
                    <AppText variant="caption" style={styles.muted}>
                      {floorDiff > 0 ? t.ar.guide.floorUp(floorDiff) : t.ar.guide.floorDown(-floorDiff)}
                    </AppText>
                  ) : null}
                </View>
              </View>
            )
          ) : (
            <AppText style={styles.text}>{t.ar.guide.whereTo}</AppText>
          )}
          {heading.status === 'ready' && heading.accuracy < 2 ? (
            <AppText variant="caption" style={styles.warn}>
              {t.ar.guide.calibrate}
            </AppText>
          ) : null}
          <View style={styles.row}>
            <OverlayButton label={destination ? t.ar.guide.change : t.ar.guide.pickPlace} icon="flag-outline" onPress={() => setPicker(true)} />
            {destination ? <OverlayButton label={t.ar.guide.stop} variant="ghost" onPress={() => setDestination(null)} /> : null}
            <OverlayButton label={t.ar.guide.scanCode} icon="qr-code-outline" variant="ghost" onPress={onScanCode} />
          </View>
          <AppText variant="caption" style={styles.muted}>
            {demo ? t.ar.guide.demoNote : t.ar.guide.refresh}
          </AppText>
        </OverlayPanel>
      </View>

      <BottomSheet visible={picker} title={t.ar.guide.pickPlace} onClose={() => setPicker(false)}>
        {ordered.length === 0 ? <AppText>{t.ar.guide.noPlaces}</AppText> : null}
        {ordered
          .filter((place) => place.id !== position.id)
          .map((place) => (
            <SheetRow
              key={place.id}
              label={`${place.name} · ${t.ar.code.placeFloor(place.floor)}`}
              onPress={() => {
                setDestination(place);
                setPicker(false);
              }}
            />
          ))}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 64, left: spacing.md, right: spacing.md, alignItems: 'flex-start' },
  fromPanel: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill },
  fromText: { color: OVERLAY.text, flexShrink: 1 },
  bottomWrap: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md },
  text: { color: OVERLAY.text, textAlign: 'center' },
  muted: { color: OVERLAY.muted, textAlign: 'center' },
  warn: { color: OVERLAY.accent, textAlign: 'center' },
  centered: { alignItems: 'center', gap: 6 },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  arrowWrap: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  destName: { color: OVERLAY.text, textAlign: 'left', fontWeight: '700' },
  distance: { color: OVERLAY.accent, textAlign: 'left', fontSize: 28, lineHeight: 34 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  label: { position: 'absolute', alignItems: 'center', width: 140, marginLeft: -70 },
  labelBox: { backgroundColor: OVERLAY.panel, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 5, alignItems: 'center', maxWidth: 140 },
  labelTarget: { backgroundColor: OVERLAY.accent },
  labelName: { color: OVERLAY.text, fontWeight: '700', fontSize: 12 },
  labelNameTarget: { color: '#1A1014' },
  labelDistance: { color: OVERLAY.muted, fontSize: 11 },
  labelPin: { width: 2, height: 14, backgroundColor: 'rgba(255,255,255,0.8)' },
  labelPinTarget: { backgroundColor: OVERLAY.accent },
});
