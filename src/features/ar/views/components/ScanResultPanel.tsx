import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import type { ScanResult } from '../../models/ar.types';

type Props = {
  result: ScanResult;
  asking: boolean;
  onAsk: (question: string) => void;
  onCopy: () => void;
  onChat: () => void;
  onRetake: () => void;
};

// Résultat de l'analyse : résumé, points clés, dates, réponse à une question, actions.
export function ScanResultPanel({ result, asking, onAsk, onCopy, onChat, onRetake }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [question, setQuestion] = useState('');
  const empty = result.text.trim().length < 12;
  const send = () => {
    const value = question.trim();
    if (value && !asking) onAsk(value);
  };

  return (
    <View style={styles.panel}>
      <View style={styles.handle} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {empty ? (
          <View style={styles.emptyBox}>
            <Ionicons name="alert-circle-outline" size={28} color={colors.textSecondary} />
            <AppText style={styles.muted}>{t.ar.scan.noText}</AppText>
          </View>
        ) : (
          <>
            <AppText variant="title" style={styles.heading}>
              {t.ar.scan.resultTitle}
            </AppText>
            {result.summary ? (
              <Section title={t.ar.scan.summary}>
                <AppText style={styles.body}>{result.summary}</AppText>
              </Section>
            ) : null}
            {result.keyPoints.length > 0 ? (
              <Section title={t.ar.scan.keyPoints}>
                {result.keyPoints.map((point) => (
                  <View key={point} style={styles.bulletRow}>
                    <View style={styles.bullet} />
                    <AppText style={[styles.body, styles.flex]}>{point}</AppText>
                  </View>
                ))}
              </Section>
            ) : null}
            {result.dates.length > 0 ? (
              <Section title={t.ar.scan.dates}>
                <View style={styles.chips}>
                  {result.dates.map((date) => (
                    <View key={date} style={styles.chip}>
                      <Ionicons name="calendar-outline" size={14} color={colors.primaryText} />
                      <AppText variant="caption" style={styles.chipText}>
                        {date}
                      </AppText>
                    </View>
                  ))}
                </View>
              </Section>
            ) : null}
            {result.answer ? (
              <Section title={t.ar.scan.answer}>
                <View style={styles.answer}>
                  <AppText style={styles.body}>{result.answer}</AppText>
                </View>
              </Section>
            ) : null}

            <View style={styles.askRow}>
              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder={t.ar.scan.askPlaceholder}
                placeholderTextColor={colors.textSecondary}
                accessibilityLabel={t.ar.scan.ask}
                returnKeyType="send"
                onSubmitEditing={send}
                maxLength={300}
                style={styles.input}
              />
              <Pressable
                onPress={send}
                disabled={asking || !question.trim()}
                accessibilityRole="button"
                accessibilityLabel={t.ar.scan.askSend}
                style={[styles.send, (asking || !question.trim()) && styles.sendOff]}
              >
                {asking ? <ActivityIndicator color={colors.onPrimary} /> : <Ionicons name="arrow-up" size={20} color={colors.onPrimary} />}
              </Pressable>
            </View>
          </>
        )}

        <View style={styles.actions}>
          {!empty ? (
            <>
              <Action icon="copy-outline" label={t.ar.scan.copyText} onPress={onCopy} />
              <Action icon="chatbubble-ellipses-outline" label={t.ar.scan.askInChat} onPress={onChat} />
            </>
          ) : null}
          <Action icon="camera-outline" label={t.ar.scan.retake} onPress={onRetake} primary />
        </View>
      </ScrollView>
    </View>
  );

  function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
      <View style={styles.section}>
        <AppText variant="caption" style={styles.sectionTitle}>
          {title.toUpperCase()}
        </AppText>
        {children}
      </View>
    );
  }

  function Action({ icon, label, onPress, primary = false }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; primary?: boolean }) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" style={[styles.action, primary && styles.actionPrimary]}>
        <Ionicons name={icon} size={18} color={primary ? colors.onPrimary : colors.primaryText} />
        <AppText variant="button" style={[styles.actionText, primary && { color: colors.onPrimary }]} numberOfLines={1}>
          {label}
        </AppText>
      </Pressable>
    );
  }
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    panel: { flex: 1, backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -16 },
    handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 8 },
    content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
    heading: { textAlign: 'left', color: colors.textPrimary, fontSize: 18 },
    section: { gap: 6 },
    sectionTitle: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 1, textAlign: 'left' },
    body: { color: colors.textPrimary, textAlign: 'left', fontSize: 14, lineHeight: 20 },
    flex: { flex: 1 },
    muted: { color: colors.textSecondary, textAlign: 'center' },
    bulletRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
    bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, marginTop: 7 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.peach },
    chipText: { color: colors.primaryText, fontWeight: '700' },
    answer: { padding: spacing.sm + 2, borderRadius: radius.md, backgroundColor: colors.status.success.background },
    askRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    input: { flex: 1, minHeight: 46, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 16, color: colors.textPrimary },
    send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    sendOff: { opacity: 0.45 },
    emptyBox: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
    actions: { gap: 8 },
    action: { minHeight: 46, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.primaryText, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
    actionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
    actionText: { color: colors.primaryText },
  });
