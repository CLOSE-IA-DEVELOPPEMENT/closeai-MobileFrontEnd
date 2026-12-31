import { AppText } from '@/shared/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import type { ScanHighlight } from '../../models/ar.types';
import { fitContain, mapBox } from '../../utils/overlay';
import { OVERLAY } from './ArOverlay';

const COLORS: Record<ScanHighlight['kind'], string> = {
  date: OVERLAY.accent,
  time: '#38BDF8',
  contact: OVERLAY.success,
};

type Props = {
  uri: string;
  imageSize: { width: number; height: number };
  highlights: ScanHighlight[];
  labels: Record<ScanHighlight['kind'], string>;
};

// Photo figée avec des cadres colorés autour des dates, heures et contacts repérés.
export function HighlightedPhoto({ uri, imageSize, highlights, labels }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (event: LayoutChangeEvent) => setBox({ w: event.nativeEvent.layout.width, h: event.nativeEvent.layout.height });
  const fit = fitContain(imageSize.width, imageSize.height, box.w, box.h);
  const ready = imageSize.width > 0 && box.w > 0;

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
      {ready
        ? highlights.map((item, index) => {
            const mapped = mapBox(item.box, fit);
            const color = COLORS[item.kind];
            return (
              <View key={`${item.kind}-${index}`} pointerEvents="none" style={[styles.frame, { left: mapped.x, top: mapped.y, width: mapped.w, height: mapped.h, borderColor: color }]}>
                <View style={[styles.tag, { backgroundColor: color }]}>
                  <AppText variant="caption" style={styles.tagText} numberOfLines={1}>
                    {labels[item.kind]}
                  </AppText>
                </View>
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000' },
  frame: { position: 'absolute', borderWidth: 2, borderRadius: 4 },
  tag: { position: 'absolute', top: -16, left: -2, paddingHorizontal: 5, borderRadius: 3 },
  tagText: { color: '#1A1014', fontSize: 9, lineHeight: 12, fontWeight: '700' },
});
