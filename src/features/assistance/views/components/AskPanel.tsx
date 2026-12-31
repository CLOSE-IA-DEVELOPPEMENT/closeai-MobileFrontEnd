import { useStrings } from '@/i18n';
import { AppText, RoundButton } from '@/shared/ui';
import { colors, fontFamilyFor, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import type { EquipmentStep, ProofDocument } from '../../models/assistance.type';
import { MAX_QUESTION_LENGTH, type AssistantQuestion } from '../../viewmodels/useAssistantQuestion';
import { PanelButton } from './PanelButton';

type Props = {
  step: EquipmentStep | null;
  assistant: AssistantQuestion;
  onSource: (document: ProofDocument, citation: { marker: number; excerpt: string }) => void;
};

// Question à l'IA : la réponse vient des documents, et chaque source s'ouvre à la bonne page.
export function AskPanel({ step, assistant, onSource }: Props) {
  const t = useStrings();
  const { state } = assistant;
  return (
    <View style={styles.content}>
      <View style={styles.row}>
        <View style={styles.round}>
          <RoundButton icon="arrow-back" label={t.assistance.ask.back} onPress={assistant.close} />
        </View>
        <AppText style={styles.title} numberOfLines={1}>
          {step?.title ?? t.assistance.ask.title}
        </AppText>
      </View>

      {state.status === 'loading' ? (
        <View style={styles.row} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} />
          <AppText style={styles.text}>{t.assistance.ask.loading}</AppText>
        </View>
      ) : state.status === 'error' ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {t.assistance.notices[state.kind]}
        </AppText>
      ) : state.status === 'answered' ? (
        <ScrollView style={styles.answer} contentContainerStyle={styles.answerContent} keyboardShouldPersistTaps="handled">
          {!state.answer.hasProof ? (
            <View style={styles.row}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.info} />
              <AppText style={styles.noProof}>{t.assistance.ask.noProof}</AppText>
            </View>
          ) : null}
          <AppText style={styles.text} selectable>
            {state.answer.text}
          </AppText>
          {state.answer.sources.map((source) => (
            <Pressable
              key={source.id}
              onPress={() => onSource(source.document, { marker: source.marker, excerpt: source.excerpt })}
              accessibilityRole="button"
              accessibilityHint={t.assistance.proof}
              style={({ pressed }) => [styles.source, pressed && styles.pressed]}
            >
              <Ionicons name="document-text-outline" size={18} color={colors.onAccent} />
              <AppText style={styles.sourceText} numberOfLines={2}>
                {t.assistance.ask.source(source.marker, source.document.title, source.document.page)}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <TextInput
        value={assistant.question}
        onChangeText={assistant.setQuestion}
        placeholder={t.assistance.ask.placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t.assistance.ask.placeholder}
        maxLength={MAX_QUESTION_LENGTH}
        multiline
        style={styles.input}
      />
      <View style={styles.buttons}>
        {step ? (
          <PanelButton
            icon="bulb-outline"
            label={t.assistance.ask.explain}
            onPress={assistant.explain}
            disabled={state.status === 'loading'}
          />
        ) : null}
        <PanelButton tone="action" icon="send" label={t.assistance.ask.send} onPress={assistant.ask} disabled={!assistant.canSend} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm + 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  round: { borderRadius: 22, backgroundColor: colors.primary },
  title: { flex: 1, fontSize: 16, fontWeight: '700', textAlign: 'left', color: colors.primary },
  text: { flexShrink: 1, textAlign: 'left', color: colors.textPrimary },
  error: { textAlign: 'left', color: colors.danger },
  noProof: { flex: 1, textAlign: 'left', fontWeight: '600', color: colors.info },
  answer: { flexGrow: 0, maxHeight: 220 },
  answerContent: { gap: spacing.sm },
  source: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.proofSoft,
  },
  sourceText: { flex: 1, fontSize: 13, fontWeight: '600', textAlign: 'left', color: colors.onAccent },
  pressed: { opacity: 0.8 },
  input: {
    minHeight: 48,
    maxHeight: 110,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.white,
    color: colors.textPrimary,
    fontFamily: fontFamilyFor('400'),
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
