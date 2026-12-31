import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { palette, radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Reference } from '../../models/reference.type';

type Props = {
  reference: Reference | null;
  onClose: () => void;
  onOpenDocument: (reference: Reference) => void;
  onCopyExcerpt: (reference: Reference) => void;
};

// Détail d'une source, en feuille du bas par-dessus le chat : « Source [1] », document, passage cité,
// puis « Ouvrir le document à cette page » et « Copier l'extrait ».
export function ReferenceSheet({ reference, onClose, onOpenDocument, onCopyExcerpt }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const meta = reference
    ? [
      reference.spaceName || null,
      reference.page !== null ? t.references.page(reference.page) : t.references.image,
      reference.version ? t.references.version(reference.version) : null,
    ]
      .filter(Boolean)
      .join(' · ')
    : '';

  return (
    <Modal visible={reference !== null} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t.references.close} />
        {reference ? (
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <AppText variant="title" style={styles.title}>
                {t.references.title}
              </AppText>
              <View style={styles.marker}>
                <AppText variant="caption" style={styles.markerText}>{`[${reference.marker}]`}</AppText>
              </View>
              <View style={styles.flex} />
              <Pressable
                onPress={onClose}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t.references.close}
                style={styles.close}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.info}>
                <View style={[styles.tile, reference.kind === 'image' && styles.tileImage]}>
                  <Ionicons
                    name={reference.kind === 'image' ? 'image-outline' : 'document-text-outline'}
                    size={24}
                    color={colors.primaryText}
                  />
                </View>
                <View style={styles.flex}>
                  <AppText variant="button" selectable style={styles.docName}>
                    {reference.documentName}
                  </AppText>
                  <AppText variant="caption" style={styles.meta}>
                    {meta}
                  </AppText>
                </View>
              </View>

              <View style={styles.excerpt}>
                <AppText selectable style={styles.excerptText}>
                  {reference.excerpt}
                </AppText>
              </View>
            </ScrollView>

            <Pressable
              onPress={() => onOpenDocument(reference)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            >
              <Ionicons name="open-outline" size={20} color={colors.white} />
              <AppText variant="button" style={styles.primaryText}>
                {reference.page !== null ? t.references.openAtPage : t.references.openDocument}
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => onCopyExcerpt(reference)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondary, pressed && styles.secondaryPressed]}
            >
              <Ionicons name="copy-outline" size={20} color={colors.primaryText} />
              <AppText variant="button" style={styles.secondaryText}>
                {t.references.copyExcerpt}
              </AppText>
            </Pressable>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  sheet: {
    maxHeight: '85%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  title: { fontSize: 22 },
  marker: { backgroundColor: palette.jaune, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  markerText: { color: colors.onAccent, fontWeight: '700' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0 },
  content: { gap: spacing.md, paddingBottom: spacing.sm },
  info: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tile: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileImage: { backgroundColor: colors.proof },
  docName: { textAlign: 'left', color: colors.textPrimary, fontWeight: '700' },
  meta: { textAlign: 'left', color: colors.textSecondary },
  excerpt: {
    padding: spacing.md,
    backgroundColor: colors.shapes.jauneSoft,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: palette.jaune,
  },
  excerptText: { fontSize: 15, lineHeight: 23, color: colors.textPrimary, textAlign: 'left' },
  primary: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  primaryText: { color: colors.white, fontWeight: '700' },
  pressed: { opacity: 0.9 },
  secondary: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
  },
  secondaryPressed: { backgroundColor: colors.surfaceTint },
  secondaryText: { color: colors.primaryText, fontWeight: '700' },
});
