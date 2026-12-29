import { fr } from '@/i18n';
import { AppText, Card, Screen, ScreenHeader } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useReferenceViewModel } from '../../viewmodels/useReferenceViewModel';
import { ExcerptBlock } from '../components/ExcerptBlock';
import { ReferenceErrorState } from '../components/ReferenceErrorState';

type Props = { referenceId: string };

// Détail d'une source : nom du document, version, page, extrait, et bouton pour ouvrir le document.
export function ReferenceDetailScreen({ referenceId }: Props) {
  const { state, retry, goBack, openDocument } = useReferenceViewModel(referenceId);
  const title = state.status === 'ready' ? fr.references.sourceNumber(state.reference.marker) : fr.references.title;

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader title={title} onBack={goBack} backLabel={fr.references.back} align="center" compact />

      {state.status === 'loading' ? (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} accessibilityLabel={fr.references.loading} />
        </View>
      ) : state.status === 'error' ? (
        <ReferenceErrorState kind={state.kind} onRetry={retry} onBack={goBack} />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Card style={styles.info}>
              <View style={[styles.tile, state.reference.kind === 'image' && styles.tileImage]}>
                <Ionicons
                  name={state.reference.kind === 'image' ? 'image-outline' : 'document-text-outline'}
                  size={24}
                  color={colors.primary}
                />
              </View>
              <View style={styles.infoTexts}>
                <AppText variant="button" selectable style={styles.docName}>
                  {state.reference.documentName}
                </AppText>
                <AppText variant="caption" style={styles.left}>
                  {[
                    state.reference.version ? fr.references.version(state.reference.version) : null,
                    state.reference.page !== null ? fr.references.page(state.reference.page) : fr.references.image,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </View>
            </Card>

            <ExcerptBlock text={state.reference.excerpt} />
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={openDocument}
              accessibilityRole="button"
              accessibilityLabel={fr.references.openDocument}
              style={({ pressed }) => [styles.open, pressed && styles.pressed]}
            >
              <Ionicons name="open-outline" size={20} color={colors.onAccent} />
              <AppText variant="button" style={styles.openText}>
                {fr.references.openDocument}
              </AppText>
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg - 4 },
  info: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, maxWidth: undefined },
  tile: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileImage: { backgroundColor: colors.proof },
  infoTexts: { flex: 1, gap: 2 },
  docName: { textAlign: 'left', color: colors.textPrimary, fontWeight: '600' },
  left: { textAlign: 'left' },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, paddingTop: spacing.sm },
  open: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  pressed: { opacity: 0.9 },
  openText: { color: colors.onAccent, fontWeight: '700' },
});