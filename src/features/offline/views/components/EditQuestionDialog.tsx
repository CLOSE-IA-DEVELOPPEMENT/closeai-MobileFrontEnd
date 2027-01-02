import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { fontFamilyFor, radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

type Props = { visible: boolean; initialText: string; onCancel: () => void; onConfirm: (text: string) => void };

// Modification du texte d'une question qui attend son envoi.
export function EditQuestionDialog({ visible, initialText, onCancel, onConfirm }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [value, setValue] = useState(initialText);
  useEffect(() => {
    if (visible) setValue(initialText);
  }, [visible, initialText]);
  const valid = value.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel={t.pending.cancel} />
        <View style={styles.dialog}>
          <AppText variant="title" style={styles.title}>
            {t.pending.editTitle}
          </AppText>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={t.pending.editPlaceholder}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={2000}
            autoFocus
            accessibilityLabel={t.pending.editTitle}
            style={styles.input}
          />
          <View style={styles.buttons}>
            <Pressable onPress={onCancel} accessibilityRole="button" style={styles.button}>
              <AppText variant="button" style={styles.cancel}>
                {t.pending.cancel}
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => valid && onConfirm(value)}
              disabled={!valid}
              accessibilityRole="button"
              style={[styles.button, styles.confirm, !valid && styles.disabled]}
            >
              <AppText variant="button" style={styles.confirmText}>
                {t.pending.editConfirm}
              </AppText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.overlay },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 20 },
  input: {
    minHeight: 96,
    maxHeight: 200,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: fontFamilyFor('400'),
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  button: { minHeight: 44, paddingHorizontal: spacing.md, justifyContent: 'center', borderRadius: radius.pill },
  cancel: { color: colors.primaryText },
  confirm: { backgroundColor: colors.accent },
  confirmText: { color: colors.onAccent },
  disabled: { opacity: 0.5 },
});
