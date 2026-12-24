import { AppText } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Pdf from 'react-native-pdf';
import type { DocumentPdfProps } from './DocumentPdf.types';

export function DocumentPdf({
  sourceUrl,
  progress,
  onLoadProgress,
  onLoadComplete,
  onPageChanged,
  onError,
  loadingLabel,
}: DocumentPdfProps) {
  return (
    <Pdf
      source={{ uri: sourceUrl, cache: true }}
      style={styles.pdf}
      trustAllCerts={false}
      onLoadProgress={onLoadProgress}
      onLoadComplete={onLoadComplete}
      onPageChanged={onPageChanged}
      onError={onError}
      renderActivityIndicator={() => (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="body">
            {loadingLabel} {Math.round(progress * 100)}%
          </AppText>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  pdf: { flex: 1, width: '100%' },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
});
