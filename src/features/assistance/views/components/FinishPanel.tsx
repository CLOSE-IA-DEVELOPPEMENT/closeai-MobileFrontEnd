import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, fontFamilyFor, radius, spacing } from '@/themes';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { PanelButton } from './PanelButton';

type Props = {
  done: number;
  total: number;
  saving: boolean;
  onCancel: () => void;
  onFinish: (note: string) => void;
};

export function FinishPanel({ done, total, saving, onCancel, onFinish }: Props) {
  const t = useStrings();
  const [note, setNote] = useState('');
  return (
    <View style={styles.content}>
      <AppText style={styles.title}>{t.assistance.intervention.finishTitle}</AppText>
      <AppText style={styles.text}>{t.assistance.intervention.progress(done, total)}</AppText>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={t.assistance.intervention.note}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t.assistance.intervention.note}
        maxLength={1000}
        multiline
        style={styles.input}
      />
      <View style={styles.buttons}>
        <PanelButton icon="arrow-back" label={t.assistance.ask.back} onPress={onCancel} disabled={saving} />
        <PanelButton
          tone="action"
          icon="checkmark-done"
          label={t.assistance.intervention.save}
          onPress={() => onFinish(note)}
          loading={saving}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm + 4 },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'left', color: colors.primary },
  text: { textAlign: 'left' },
  input: {
    minHeight: 72,
    maxHeight: 130,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.white,
    color: colors.textPrimary,
    textAlignVertical: 'top',
    fontFamily: fontFamilyFor('400'),
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
