import { fr } from '@/i18n';
import type { DocumentTarget } from '@/shared/navigation/routes';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useDocumentViewerViewModel } from '../../viewmodels/useDocumentViewerViewModel';
import { DocumentErrorState } from '../components/DocumentErrorState';
import { ImageViewer } from '../components/ImageViewer';
import { PdfViewer } from '../components/PdfViewer';

type Props = { target: DocumentTarget };

// Visualiseur : PDF ouvert sur la page citée, ou image. Le bas de l'écran indique la page
// et propose d'ouvrir le fichier avec une autre application.
export function DocumentViewerScreen({ target }: Props) {
  const { state, pageInfo, retry, goBack, onRenderError, onPdfLoaded, onPageChanged, openElsewhere } =
    useDocumentViewerViewModel(target);

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader
        title={fr.viewer.title}
        subtitle={target.name || undefined}
        onBack={goBack}
        backLabel={fr.viewer.back}
        align="center"
        compact
      />

      {state.status === 'loading' ? (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} />
          <AppText variant="caption">
            {state.percent === null ? fr.viewer.loading : `${fr.viewer.loading} ${fr.viewer.percent(state.percent)}`}
          </AppText>
        </View>
      ) : state.status === 'error' ? (
        <DocumentErrorState kind={state.kind} onRetry={retry} onBack={goBack} />
      ) : (
        <>
          {target.kind === 'pdf' ? (
            <PdfViewer
              uri={state.uri}
              initialPage={target.page ?? 1}
              onLoaded={onPdfLoaded}
              onPageChanged={onPageChanged}
              onError={onRenderError}
            />
          ) : (
            <ImageViewer uri={state.uri} label={target.name} onError={onRenderError} />
          )}

          <View style={styles.footer}>
            <AppText variant="caption" accessibilityLiveRegion="polite" style={styles.pageText}>
              {target.kind === 'pdf' && pageInfo ? fr.viewer.pageOf(pageInfo.current, pageInfo.total) : ''}
            </AppText>
            <Pressable
              onPress={openElsewhere}
              accessibilityRole="button"
              accessibilityLabel={fr.viewer.openElsewhere}
              style={({ pressed }) => [styles.share, pressed && styles.pressed]}
            >
              <Ionicons name="share-outline" size={20} color={colors.onAccent} />
              <AppText variant="button" style={styles.shareText}>
                {fr.viewer.openElsewhereShort}
              </AppText>
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  pageText: { flex: 1, textAlign: 'left' },
  share: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  pressed: { opacity: 0.9 },
  shareText: { color: colors.onAccent, fontWeight: '700' },
});