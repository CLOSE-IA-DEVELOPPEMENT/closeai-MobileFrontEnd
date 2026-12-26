import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, fontFamilyFor, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

type Props = {
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  // Texte à placer dans la zone de saisie (« Reformuler ma question »).
  draft?: { text: string; key: number } | null;
};

// Zone de saisie : champ, bouton d'envoi rond orange, bouton « Arrêter » pendant la réponse.
export function ChatComposer({ streaming, onSend, onStop, draft }: Props) {
  const [value, setValue] = useState('');
  const [appliedKey, setAppliedKey] = useState<number | null>(null);
  if (draft && draft.key !== appliedKey) {
    setAppliedKey(draft.key);
    setValue(draft.text);
  }
  const canSend = value.trim().length > 0 && !streaming;

  const submit = () => {
    if (!canSend) return;
    onSend(value);
    setValue('');
  };

  return (
    <View style={styles.wrap}>
      {streaming ? (
        <Pressable onPress={onStop} accessibilityRole="button" accessibilityLabel={fr.chat.stop} style={styles.stop}>
          <Ionicons name="stop-circle-outline" size={20} color={colors.primary} />
          <AppText variant="button" style={styles.stopText}>
            {fr.chat.stop}
          </AppText>
        </Pressable>
      ) : null}
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder={fr.chat.placeholder}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={2000}
          editable={!streaming}
          accessibilityLabel={fr.chat.placeholder}
          style={styles.input}
        />
        <Pressable
          onPress={submit}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel={fr.chat.send}
          style={[styles.send, !canSend && styles.sendDisabled]}
        >
          <Ionicons name="arrow-up" size={22} color={colors.onAccent} />
        </Pressable>
      </View>
      <AppText variant="caption" style={styles.footer}>
        {fr.chat.footer}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  stop: {
    alignSelf: 'center',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
  },
  stopText: { color: colors.primary },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 28,
    paddingLeft: spacing.md,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 40,
    paddingVertical: 8,
    fontSize: 15,
    color: colors.textPrimary,
    fontFamily: fontFamilyFor('400'),
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.45 },
  footer: { textAlign: 'center', color: colors.textMuted, fontSize: 11, paddingBottom: spacing.xs },
});
