import { useThemedStyles, type ThemeColors } from '@/themes';
import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

type Props = {
  uri: string;
  label: string;
  scale: number; // 1 = largeur de l'écran
  focusY: number; // 0 à 1 : hauteur du passage entouré
};

// Page (ou image) avec le passage entouré. Défile tout seul jusqu'au passage ; zoom par paliers.
export function ProofViewer({ uri, label, scale, focusY }: Props) {
  const styles = useThemedStyles(makeStyles);
  const vertical = useRef<ComponentRef<typeof ScrollView>>(null);
  const horizontal = useRef<ComponentRef<typeof ScrollView>>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [ratio, setRatio] = useState<number | null>(null);

  const onLayout = (event: LayoutChangeEvent) =>
    setBox({ w: event.nativeEvent.layout.width, h: event.nativeEvent.layout.height });

  const width = box.w * scale;
  const height = ratio ? width * ratio : 0;

  const scrollToPassage = useCallback(() => {
    if (!height || box.h === 0) return;
    const y = Math.max(0, Math.min(height - box.h, focusY * height - box.h / 3));
    vertical.current?.scrollTo({ y, animated: true });
  }, [height, box.h, focusY]);

  useEffect(() => {
    const timer = setTimeout(scrollToPassage, 150);
    return () => clearTimeout(timer);
  }, [scrollToPassage]);

  return (
    <View style={styles.root} onLayout={onLayout}>
      {box.w > 0 ? (
        <ScrollView ref={vertical} contentContainerStyle={styles.vertical} showsVerticalScrollIndicator>
          <ScrollView ref={horizontal} horizontal={scale > 1} scrollEnabled={scale > 1} showsHorizontalScrollIndicator={scale > 1}>
            <Image
              source={{ uri }}
              accessibilityLabel={label}
              contentFit="fill"
              style={{ width, height: height || box.h }}
              onLoad={(event) => {
                const { width: w, height: h } = event.source;
                if (w > 0) setRatio(h / w);
              }}
            />
          </ScrollView>
        </ScrollView>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.peach },
    vertical: { flexGrow: 1 },
  });
