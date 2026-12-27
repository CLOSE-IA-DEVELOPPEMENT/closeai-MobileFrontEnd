import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, fontFamilyFor, radius, spacing } from '@/themes';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

type Props = {
  visible: boolean;
  initialTitle: string;
  onCancel: () => void;
  onConfirm: (title: string) => void;
};

export function RenameDialog({ visible, initialTitle, onCancel, onConfirm }: Props) {
  const [value, setValue] = useState(initialTitle);
  useEffect(() => {
    if (visible) setValue(initialTitle);
  }, [visible, initialTitle]);
  const valid = value.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onCancel} />
        <View style={styles.dialog}>
          <AppText variant="title" style={styles.title}>
            {fr.chat.renameTitle}
          </AppText>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={fr.chat.renamePlaceholder}
            placeholderTextColor={colors.textMuted}
            maxLength={120}
            autoFocus
            selectTextOnFocus
            returnKeyType="done"
            onSubmitEditing={() => valid && onConfirm(value)}
            accessibilityLabel={fr.chat.renameTitle}
            style={styles.input}
          />
          <View style={styles.buttons}>
            <Pressable onPress={onCancel} accessibilityRole="button" style={styles.button}>
              <AppText variant="button" style={styles.cancel}>
                {fr.chat.sheet.cancel}
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => valid && onConfirm(value)}
              disabled={!valid}
              accessibilityRole="button"
              style={[styles.button, styles.confirm, !valid && styles.disabled]}
            >
              <AppText variant="button" style={styles.confirmText}>
                {fr.chat.renameConfirm}
              </AppText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { fontSize: 20 },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: fontFamilyFor('400'),
    color: colors.textPrimary,
    backgroundColor: colors.white,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  button: { minHeight: 44, paddingHorizontal: spacing.md, justifyContent: 'center', borderRadius: radius.pill },
  cancel: { color: colors.primary },
  confirm: { backgroundColor: colors.accent },
  confirmText: { color: colors.onAccent },
  disabled: { opacity: 0.5 },
});
