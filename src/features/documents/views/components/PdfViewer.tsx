import { colors, spacing } from '@/themes';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Pdf from 'react-native-pdf';

type Props = {
  uri: string;
  initialPage: number; // page à afficher à l'ouverture (à partir de 1)
  onLoaded: (totalPages: number) => void;
  onPageChanged: (page: number, totalPages: number) => void;
  onError: () => void;
};


export function PdfViewer({ uri, initialPage, onLoaded, onPageChanged, onError }: Props) {
  
  const source = useMemo(() => ({ uri }), [uri]);

  return (
    <View style={styles.container}>
      <Pdf
        source={source}
        page={initialPage}
        fitPolicy={0}
        minScale={1}
        maxScale={4}
        spacing={spacing.sm}
        enableDoubleTapZoom
        enableAntialiasing
        trustAllCerts={false}
        style={styles.pdf}
        renderActivityIndicator={() => <ActivityIndicator color={colors.primary} />}
        onLoadComplete={(totalPages) => onLoaded(totalPages)}
        onPageChanged={(page, totalPages) => onPageChanged(page, totalPages)}
        onError={() => onError()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.peach },
  pdf: { flex: 1, backgroundColor: 'transparent' },
});