import { logActivity } from '@/features/history/services/activityLog';
import { useStrings } from '@/i18n';
import type { DocumentTarget } from '@/shared/navigation/routes';
import { AppText, RoundButton, Screen, ScreenHeader } from '@/shared/ui';
import { palette, radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useDocumentViewerViewModel } from '../../viewmodels/useDocumentViewerViewModel';
import { useProofViewModel } from '../../viewmodels/useProofViewModel';
import { clampPage, nextScale, primaryAction } from '../../utils/viewerNav';
import { DocumentErrorState } from '../components/DocumentErrorState';
import { ImageViewer } from '../components/ImageViewer';
import { PdfViewer, type PdfViewerHandle } from '../components/PdfViewer';
import { ProofViewer } from '../components/ProofViewer';

type Props = { target: DocumentTarget };

// Visualisation de la preuve : PDF ouvert sur la page citée (ou image), page X / Y, zoom,
// page précédente / suivante, passage cité, et retour à la réponse.
export function DocumentViewerScreen({ target }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { state, pageInfo, retry, goBack, onRenderError, onPdfLoaded, onPageChanged, openElsewhere } =
    useDocumentViewerViewModel(target);
  const pdf = useRef<PdfViewerHandle>(null);
  const proofState = useProofViewModel({
    documentId: target.documentId,
    spaceId: target.spaceId,
    kind: target.kind,
    version: target.version,
    page: target.page,
    excerpt: target.excerpt,
  });
  // Vue « passage surligné » (image de la page avec le passage entouré) ou document complet.
  const [fullDocument, setFullDocument] = useState(false);
  const [proofScale, setProofScale] = useState(1);
  const proof = proofState.status === 'ready' && proofState.proof.count > 0 ? proofState.proof : null;
  const proofActive = proof !== null && !fullDocument;

  // Garde une trace du document consulté dans l'historique.
  useEffect(() => {
    if (!target.name) return;
    void logActivity({
      kind: 'document',
      title: target.name,
      target: { type: 'document', documentId: target.documentId, spaceId: target.spaceId, name: target.name, fileKind: target.kind },
    });
  }, [target.documentId, target.spaceId, target.name, target.kind]);
  const [scale, setScale] = useState(1);
  const [passageOpen, setPassageOpen] = useState(true);

  const isPdf = target.kind === 'pdf';
  const fromAnswer = target.marker != null;
  const current = pageInfo?.current ?? null;
  const total = pageInfo?.total ?? 0;
  const action = primaryAction({ fromAnswer, citedPage: target.page, currentPage: current });
  const onCitedPage = target.page !== null && current === target.page;
  const showPassage = isPdf && !!target.excerpt && (onCitedPage || current === null);

  const goTo = (page: number) => {
    if (total > 0) pdf.current?.goToPage(clampPage(page, total));
  };

  const toggle = proof ? (
    <Pressable
      onPress={() => setFullDocument((value) => !value)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
    >
      <Ionicons name={fullDocument ? 'scan-outline' : 'document-text-outline'} size={18} color={colors.primaryText} />
      <AppText variant="button" style={styles.toggleText}>
        {fullDocument ? t.viewer.proofOn : t.viewer.proofOff}
      </AppText>
    </Pressable>
  ) : null;
  const banner =
    proofState.status === 'loading' ? t.viewer.locating : proofState.status === 'ready' && proofState.proof.count === 0 ? t.viewer.notLocated : null;

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader
        title={target.name || t.viewer.title}
        onBack={goBack}
        backLabel={t.viewer.back}
        compact
        right={
          <View style={styles.headerRight}>
            {proofActive && isPdf && proof ? (
              <View style={styles.chip} accessibilityLiveRegion="polite">
                <AppText variant="caption" style={styles.chipText}>
                  {t.viewer.pageChip(proof.page, proof.pageCount)}
                </AppText>
              </View>
            ) : isPdf && pageInfo ? (
              <View style={styles.chip} accessibilityLiveRegion="polite">
                <AppText variant="caption" style={styles.chipText}>
                  {t.viewer.pageChip(pageInfo.current, pageInfo.total)}
                </AppText>
              </View>
            ) : null}
            {state.status === 'ready' ? (
              <RoundButton icon="ellipsis-horizontal" label={t.viewer.more} onPress={openElsewhere} />
            ) : null}
          </View>
        }
      />

      {!proofActive && banner ? (
        <View style={styles.banner} accessibilityLiveRegion="polite">
          <AppText variant="caption" style={styles.bannerText}>
            {banner}
          </AppText>
        </View>
      ) : null}

      {proofActive && proof ? (
        <>
          <View style={styles.viewer}>
            <ProofViewer uri={proof.uri} label={target.name} scale={proofScale} focusY={proof.focusY} />
            <View style={styles.zoom} pointerEvents="box-none">
              <ZoomButton icon="add" label={t.viewer.zoomIn} onPress={() => setProofScale((value) => nextScale(value, 1))} />
              <ZoomButton icon="remove" label={t.viewer.zoomOut} onPress={() => setProofScale((value) => nextScale(value, -1))} />
            </View>
          </View>
          {target.excerpt ? (
            <Pressable
              onPress={() => setPassageOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityState={{ expanded: passageOpen }}
              style={styles.passage}
            >
              <View style={styles.passageTag}>
                <AppText variant="caption" style={styles.passageTagText}>
                  {t.viewer.passage(target.marker ?? null)}
                </AppText>
                <Ionicons name={passageOpen ? 'chevron-down' : 'chevron-up'} size={14} color={colors.white} />
              </View>
              {passageOpen ? (
                <AppText numberOfLines={4} style={styles.passageText}>
                  {target.excerpt}
                </AppText>
              ) : null}
            </Pressable>
          ) : null}
          <View style={styles.footer}>{toggle}</View>
        </>
      ) : state.status === 'loading' ? (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primaryText} />
          <AppText variant="caption">
            {state.percent === null ? t.viewer.loading : `${t.viewer.loading} ${t.viewer.percent(state.percent)}`}
          </AppText>
        </View>
      ) : state.status === 'error' ? (
        <DocumentErrorState kind={state.kind} onRetry={retry} onBack={goBack} />
      ) : (
        <>
          <View style={styles.viewer}>
            {isPdf ? (
              <PdfViewer
                ref={pdf}
                uri={state.uri}
                initialPage={target.page ?? 1}
                scale={scale}
                onLoaded={onPdfLoaded}
                onPageChanged={onPageChanged}
                onScaleChanged={setScale}
                onError={onRenderError}
              />
            ) : (
              <ImageViewer uri={state.uri} label={target.name} onError={onRenderError} />
            )}

            {isPdf ? (
              <View style={styles.zoom} pointerEvents="box-none">
                <ZoomButton icon="add" label={t.viewer.zoomIn} onPress={() => setScale((value) => nextScale(value, 1))} />
                <ZoomButton icon="remove" label={t.viewer.zoomOut} onPress={() => setScale((value) => nextScale(value, -1))} />
              </View>
            ) : null}
          </View>

          {proof ? <View style={styles.footer}>{toggle}</View> : null}

          {showPassage ? (
            <Pressable
              onPress={() => setPassageOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityState={{ expanded: passageOpen }}
              style={styles.passage}
            >
              <View style={styles.passageTag}>
                <AppText variant="caption" style={styles.passageTagText}>
                  {t.viewer.passage(target.marker ?? null)}
                </AppText>
                <Ionicons name={passageOpen ? 'chevron-down' : 'chevron-up'} size={14} color={colors.white} />
              </View>
              {passageOpen ? (
                <AppText numberOfLines={5} style={styles.passageText}>
                  {target.excerpt}
                </AppText>
              ) : null}
            </Pressable>
          ) : null}

          {isPdf ? (
            <AppText variant="caption" style={styles.hint}>
              {t.viewer.pinchHint}
            </AppText>
          ) : null}

          <View style={styles.footer}>
            {isPdf ? (
              <NavButton
                icon="chevron-back"
                label={t.viewer.previousPage}
                disabled={current === null || current <= 1}
                onPress={() => goTo((current ?? 1) - 1)}
              />
            ) : null}

            <Pressable
              onPress={action === 'page' ? () => goTo(target.page ?? 1) : action === 'answer' ? goBack : openElsewhere}
              accessibilityRole="button"
              style={({ pressed }) => [styles.main, pressed && styles.pressed]}
            >
              <Ionicons
                name={action === 'page' ? 'document-text-outline' : action === 'answer' ? 'chatbox-outline' : 'share-outline'}
                size={18}
                color={colors.white}
              />
              <AppText variant="button" numberOfLines={1} style={styles.mainText}>
                {action === 'page' ? t.viewer.goToPage : action === 'answer' ? t.viewer.backToAnswer : t.viewer.openElsewhereShort}
              </AppText>
            </Pressable>

            {isPdf ? (
              <NavButton
                icon="chevron-forward"
                label={t.viewer.nextPage}
                disabled={current === null || current >= total}
                onPress={() => goTo((current ?? 1) + 1)}
              />
            ) : null}
          </View>
        </>
      )}
    </Screen>
  );
}

function ZoomButton({ icon, label, onPress }: { icon: 'add' | 'remove'; label: string; onPress: () => void }) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.zoomButton, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={22} color={colors.primaryText} />
    </Pressable>
  );
}

function NavButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'chevron-back' | 'chevron-forward';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.nav, disabled && styles.navDisabled]}
    >
      <Ionicons name={icon} size={22} color={colors.primaryText} />
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  chip: { backgroundColor: palette.jaune, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { color: colors.onAccent, fontWeight: '700' },
  viewer: { flex: 1 },
  zoom: { position: 'absolute', right: spacing.md, bottom: spacing.md, gap: spacing.sm },
  zoomButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  passage: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.sm,
    paddingTop: spacing.md,
    backgroundColor: colors.shapes.jauneSoft,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    gap: spacing.xs,
  },
  passageTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginTop: -spacing.md - 10,
  },
  passageTagText: { color: colors.white, fontWeight: '700' },
  passageText: { fontSize: 14, lineHeight: 21, color: colors.textPrimary, textAlign: 'left' },
  hint: { textAlign: 'center', color: colors.textSecondary, paddingTop: spacing.xs },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
  },
  nav: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  navDisabled: { opacity: 0.4 },
  toggle: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
  },
  toggleText: { color: colors.primaryText },
  banner: { backgroundColor: colors.shapes.jauneSoft, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  bannerText: { color: colors.textPrimary, textAlign: 'center' },
  main: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
  },
  pressed: { opacity: 0.9 },
  mainText: { color: colors.white, fontWeight: '700', flexShrink: 1 },
});
