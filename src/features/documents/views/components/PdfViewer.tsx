import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Pdf, { type PdfRef } from 'react-native-pdf';

type Props = {
  uri: string;
  initialPage: number; // page à afficher à l'ouverture (à partir de 1)
  scale: number; // zoom (1 = largeur de l'écran)
  onLoaded: (totalPages: number) => void;
  onPageChanged: (page: number, totalPages: number) => void;
  onScaleChanged: (scale: number) => void;
  onError: () => void;
};

export type PdfViewerHandle = { goToPage: (page: number) => void };

export const PdfViewer = forwardRef<PdfViewerHandle, Props>(function PdfViewer(
  { uri, initialPage, scale, onLoaded, onPageChanged, onScaleChanged, onError },
  ref,
) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const source = useMemo(() => ({ uri }), [uri]);
  const pdf = useRef<PdfRef>(null);

  useImperativeHandle(ref, () => ({ goToPage: (page) => pdf.current?.setPage(page) }), []);

  return (
    <View style={styles.container}>
      <Pdf
        ref={pdf}
        source={source}
        page={initialPage}
        scale={scale}
        fitPolicy={0}
        minScale={1}
        maxScale={4}
        spacing={spacing.sm}
        enableDoubleTapZoom
        enableAntialiasing
        trustAllCerts={false}
        style={styles.pdf}
        renderActivityIndicator={() => <ActivityIndicator color={colors.primaryText} />}
        onLoadComplete={(totalPages) => onLoaded(totalPages)}
        onPageChanged={(page, totalPages) => onPageChanged(page, totalPages)}
        onScaleChanged={onScaleChanged}
        onError={() => onError()}
      />
    </View>
  );
});

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.peach },
  pdf: { flex: 1, backgroundColor: 'transparent' },
});
