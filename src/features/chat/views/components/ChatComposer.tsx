import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, fontFamilyFor, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useVoiceInput } from '../../viewmodels/useVoiceInput';
import type { VoiceFailure } from '../../utils/voice';

type Props = {
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  // Texte à placer dans la zone de saisie (« Reformuler ma question »).
  draft?: { text: string; key: number } | null;
  // Dictée vocale : hors ligne (reconnaissance sur l'appareil) et signalement d'erreur.
  offline?: boolean;
  onVoiceError?: (failure: VoiceFailure) => void;
};

// Zone de saisie : champ, micro, bouton d'envoi rond orange, bouton « Arrêter » pendant la réponse.
export function ChatComposer({ streaming, onSend, onStop, draft, offline = false, onVoiceError }: Props) {
  const [value, setValue] = useState('');
  const [appliedKey, setAppliedKey] = useState<number | null>(null);
  if (draft && draft.key !== appliedKey) {
    setAppliedKey(draft.key);
    setValue(draft.text);
  }
  const voice = useVoiceInput({
    onChangeText: setValue,
    onError: useCallback((failure: VoiceFailure) => onVoiceError?.(failure), [onVoiceError]),
    offline,
  });
  const canSend = value.trim().length > 0 && !streaming;

  const submit = () => {
    if (!canSend) return;
    voice.stop();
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
          onPress={() => void voice.toggle(value)}
          disabled={streaming}
          accessibilityRole="button"
          accessibilityLabel={voice.isListening ? fr.chat.voice.stop : fr.chat.voice.start}
          accessibilityState={{ selected: voice.isListening, disabled: streaming }}
          style={[styles.mic, voice.isListening && styles.micActive, streaming && styles.sendDisabled]}
        >
          <Ionicons
            name={voice.isListening ? 'stop' : 'mic-outline'}
            size={22}
            color={voice.isListening ? colors.white : colors.primary}
          />
        </Pressable>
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
      {voice.isListening ? (
        <AppText variant="caption" style={styles.listening} accessibilityLiveRegion="polite">
          {fr.chat.voice.listening}
        </AppText>
      ) : null}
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
  mic: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  micActive: { backgroundColor: colors.danger },
  sendDisabled: { opacity: 0.45 },
  listening: { textAlign: 'center', color: colors.danger, fontWeight: '600' },
  footer: { textAlign: 'center', color: colors.textMuted, fontSize: 11, paddingBottom: spacing.xs },
});