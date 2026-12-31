import { useStrings } from '@/i18n';
import type { ReportPayload, ReportReason } from '@/features/offline/models/offline.types';
import { AppText } from '@/shared/ui';
import { fontFamilyFor, radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const REASONS: ReportReason[] = ['incorrect', 'bad_source', 'incomplete', 'off_topic', 'inappropriate', 'other'];
const MAX_COMMENT = 300;

type Props = {
  visible: boolean;
  onCancel: () => void;
  onSubmit: (payload: ReportPayload) => void;
};

// Feuille « Signaler cette réponse » : motif (un seul), commentaire facultatif, envoi.
export function ReportSheet({ visible, onCancel, onSubmit }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason>('incorrect');
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (visible) {
      setReason('incorrect');
      setComment('');
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel={t.report.close} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.handle} />
          <AppText variant="title" style={styles.title}>
            {t.report.title}
          </AppText>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.scroll}>
            <View accessibilityRole="radiogroup" style={styles.reasons}>
              {REASONS.map((value) => {
                const selected = value === reason;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setReason(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={styles.reasonRow}
                  >
                    <View style={[styles.radio, selected && styles.radioOn]}>{selected ? <View style={styles.radioDot} /> : null}</View>
                    <AppText style={styles.reasonText}>{t.report.reasons[value]}</AppText>
                  </Pressable>
                );
              })}
            </View>

            <AppText variant="caption" style={styles.label}>
              {t.report.comment}
            </AppText>
            <TextInput
              value={comment}
              onChangeText={(text) => setComment(text.slice(0, MAX_COMMENT))}
              placeholder={t.report.commentPlaceholder}
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={MAX_COMMENT}
              accessibilityLabel={t.report.comment}
              style={styles.input}
            />
            <AppText variant="caption" style={styles.counter}>
              {comment.length}/{MAX_COMMENT}
            </AppText>
            <AppText variant="caption" style={styles.privacy}>
              {t.report.privacy}
            </AppText>
          </ScrollView>

          <Pressable
            onPress={() => onSubmit({ reason, comment: comment.trim() })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.send, pressed && { opacity: 0.85 }]}
          >
            <AppText variant="button" style={styles.sendText}>
              {t.report.send}
            </AppText>
          </Pressable>
          <Pressable onPress={onCancel} accessibilityRole="button" style={styles.cancel}>
            <AppText variant="button" style={styles.cancelText}>
              {t.report.cancel}
            </AppText>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    maxHeight: '90%',
    gap: spacing.sm,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginBottom: spacing.xs },
  title: { fontSize: 20, textAlign: 'center' },
  scroll: { flexGrow: 0 },
  reasons: { gap: 2 },
  reasonRow: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.primaryText },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  reasonText: { flex: 1, textAlign: 'left', fontSize: 15, color: colors.textPrimary },
  label: { textAlign: 'left', color: colors.textSecondary, fontWeight: '600', marginTop: spacing.sm },
  input: {
    minHeight: 84,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    marginTop: spacing.xs,
    fontSize: 14,
    color: colors.textPrimary,
    fontFamily: fontFamilyFor('400'),
  },
  counter: { textAlign: 'right', color: colors.textSecondary, marginTop: 2 },
  privacy: { textAlign: 'left', color: colors.textSecondary, marginTop: spacing.xs },
  send: { minHeight: 52, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: spacing.xs },
  sendText: { color: colors.white },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: colors.primaryText, fontWeight: '700' },
});
