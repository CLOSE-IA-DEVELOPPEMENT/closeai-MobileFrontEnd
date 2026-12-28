import { getDocumentDownloadUrl } from '@/features/documents/services/documentService';
import type { DocumentDownloadErrorKind } from '@/features/documents/services/documentService';
import { fr } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DocumentPdf } from './DocumentPdf';

type Props = {
  spaceId: string;
  sourceId: string;
  name: string;
  mimeType: string;
};

export function DocumentViewerScreen({ spaceId, sourceId, name, mimeType }: Props) {
  const router = useRouter();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<DocumentDownloadErrorKind | 'open' | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const isImage = mimeType.startsWith('image/');
  const requestKey = `${spaceId}/${sourceId}`;

  useEffect(() => {
    let active = true;
    void getDocumentDownloadUrl(spaceId, sourceId)
      .then((result) => {
        if (!active) return;
        setUrl(result.url);
        setError(null);
        setImageFailed(false);
        setLoadedFor(requestKey);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const value =
          typeof cause === 'object' && cause !== null && 'kind' in cause
            ? cause.kind
            : undefined;
        const kind: DocumentDownloadErrorKind =
          value === 'network' || value === 'forbidden' || value === 'not_found'
            ? value
            : 'unknown';
        setError(kind);
        setLoadedFor(requestKey);
      });
    return () => {
      active = false;
    };
  }, [requestKey, spaceId, sourceId]);

  const retry = () => {
    setUrl(null);
    setError(null);
    setLoadedFor(null);
    setImageFailed(false);
    void getDocumentDownloadUrl(spaceId, sourceId)
      .then((result) => {
        setUrl(result.url);
        setLoadedFor(requestKey);
      })
      .catch((cause: unknown) => {
        const value =
          typeof cause === 'object' && cause !== null && 'kind' in cause
            ? cause.kind
            : undefined;
        const kind: DocumentDownloadErrorKind =
          value === 'network' || value === 'forbidden' || value === 'not_found'
            ? value
            : 'unknown';
        setError(kind);
        setLoadedFor(requestKey);
      });
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(routes.spaceDetail(spaceId));
  };

  const loading = loadedFor !== requestKey;
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader
        title={name || fr.documents.viewer.title}
        onBack={goBack}
        backLabel={fr.documents.viewer.back}
        compact
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} accessibilityLabel={fr.documents.viewer.loading} />
          <AppText variant="body">{fr.documents.viewer.loading}</AppText>
        </View>
      ) : error ? (
        <View style={styles.center} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={40} color={colors.danger} />
          <AppText variant="body" style={styles.message}>
            {fr.documents.viewer.errors[error]}
          </AppText>
          {error !== 'forbidden' && error !== 'not_found' ? (
            <Pressable onPress={retry} accessibilityRole="button" style={styles.button}>
              <AppText variant="button" style={styles.buttonText}>
                {fr.documents.viewer.retry}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : isImage && url && !imageFailed ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: url }}
            style={styles.image}
            contentFit="contain"
            accessibilityLabel={name}
            onError={() => setImageFailed(true)}
          />
        </View>
      ) : !isImage && url ? (
        <View style={styles.pdfContainer}>
          <DocumentPdf
            sourceUrl={url}
            progress={pdfProgress}
            onLoadProgress={setPdfProgress}
            onLoadComplete={(numberOfPages) => {
              setPageCount(numberOfPages);
              setPdfProgress(1);
            }}
            onPageChanged={setPage}
            onError={() => setError('open')}
            loadingLabel={fr.documents.viewer.pdfLoading}
            openLabel={fr.documents.viewer.open}
            webHint={fr.documents.viewer.pdfWebHint}
          />
          {pageCount > 0 ? (
            <View style={styles.pdfFooter}>
              <AppText variant="caption">
                {fr.documents.viewer.page} {page} / {pageCount}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.center}>
          <Ionicons
            name={isImage ? 'image-outline' : 'document-text-outline'}
            size={52}
            color={colors.primary}
          />
          <AppText variant="body" style={styles.message}>
            {isImage ? fr.documents.viewer.errors.unknown : fr.documents.viewer.pdfHint}
          </AppText>
          {isImage ? (
            <Pressable onPress={retry} accessibilityRole="button" style={styles.button}>
              <AppText variant="button" style={styles.buttonText}>
                {fr.documents.viewer.retry}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  message: { textAlign: 'center' },
  imageContainer: {
    flex: 1,
    margin: spacing.md,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  image: { flex: 1, width: '100%' },
  pdfContainer: {
    flex: 1,
    margin: spacing.md,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  pdfFooter: {
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  buttonText: { color: colors.onAccent, fontWeight: '700' },
});
