import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, palette, spacing } from '@/themes';
import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Image as SvgImage, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { CapturedPhoto } from '../../models/assistance.type';
import type { Size } from '../../utils/anchor';
import { PanelButton } from './PanelButton';

type Props = {
  photo: CapturedPhoto;
  // Inscrit sur la photo : équipement, étape et date.
  caption: string;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (base64: string) => void;
  onExportError: () => void;
};

const EXPORT_TIMEOUT_MS = 10_000;
const CAPTION_HEIGHT = 26;

// Dessin au doigt sur la photo. L'image finale (photo, traits et légende) est produite par le SVG lui-même.
export function PhotoAnnotator({ photo, caption, saving, error, onCancel, onSave, onExportError }: Props) {
  const t = useStrings();
  const svg = useRef<Svg>(null);
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  const [strokes, setStrokes] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const ratio = Math.min(area.width / photo.width, area.height / photo.height);
  const width = Math.floor(photo.width * ratio);
  const height = Math.floor(photo.height * ratio);

  const point = ({ nativeEvent }: GestureResponderEvent) =>
    `${Math.round(nativeEvent.locationX)} ${Math.round(nativeEvent.locationY)}`;

  const save = () => {
    setIsExporting(true);
    let finished = false;
    const finish = (base64: string | null) => {
      if (finished) return;
      finished = true;
      setIsExporting(false);
      if (base64) onSave(base64);
      else onExportError();
    };
    setTimeout(() => finish(null), EXPORT_TIMEOUT_MS);
    try {
      svg.current?.toDataURL((base64) => finish(base64.replace(/\s/g, '')));
    } catch {
      finish(null);
    }
  };

  const busy = saving || isExporting;

  return (
    <View style={styles.root}>
      <AppText style={styles.hint}>{t.assistance.annotate.hint}</AppText>
      <View
        style={styles.area}
        onLayout={({ nativeEvent: { layout } }) => setArea({ width: layout.width, height: layout.height })}
      >
        {width > 0 && height > 0 ? (
          <View style={{ width, height }}>
            <Svg ref={svg} width={width} height={height}>
              <SvgImage href={{ uri: photo.uri }} width={width} height={height} onLoad={() => setIsLoaded(true)} />
              {strokes.map((stroke, index) => (
                <Path
                  key={index}
                  d={stroke}
                  stroke={palette.orange}
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              ))}
              <Rect y={height - CAPTION_HEIGHT} width={width} height={CAPTION_HEIGHT} fill="rgba(43, 17, 21, 0.75)" />
              <SvgText x={8} y={height - 9} fontSize={11} fontWeight="bold" fill={palette.creme}>
                {caption}
              </SvgText>
            </Svg>
            {/* Reçoit le doigt : les positions sont ainsi toujours relatives à la photo. */}
            <View
              style={StyleSheet.absoluteFill}
              onStartShouldSetResponder={() => !busy}
              onResponderTerminationRequest={() => false}
              onResponderGrant={(event) => {
                const start = point(event);
                setStrokes((previous) => [...previous, `M${start} L${start}`]);
              }}
              onResponderMove={(event) => {
                const next = point(event);
                setStrokes((previous) => [...previous.slice(0, -1), `${previous[previous.length - 1]} L${next}`]);
              }}
            />
          </View>
        ) : null}
      </View>
      {error ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
      <View style={styles.buttons}>
        <PanelButton icon="close" label={t.assistance.annotate.cancel} onPress={onCancel} disabled={busy} />
        <PanelButton
          icon="arrow-undo"
          label={t.assistance.annotate.undo}
          onPress={() => setStrokes((previous) => previous.slice(0, -1))}
          disabled={busy || strokes.length === 0}
        />
        <PanelButton
          tone="action"
          icon="checkmark"
          label={t.assistance.annotate.save}
          onPress={save}
          loading={busy}
          disabled={!isLoaded}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: spacing.sm, padding: spacing.md },
  hint: { color: colors.white },
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { color: palette.jauneClair, fontWeight: '600' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
