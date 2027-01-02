import type { Reference } from '@/features/references';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ChatMessage } from '../../models/chatState';
import { MessageActions } from './MessageActions';
import { MessageText } from './MessageText';
import { ReportStatus } from './ReportStatus';
import { SourcesSheet } from './SourcesSheet';
import { StreamingDots } from './StreamingDots';
import { formatClock } from '../../utils/groupByDate';

type Props = {
  message: ChatMessage;
  isLast: boolean;
  saved: boolean;
  speaking: boolean;
  onSpeak: () => void;
  onOpenReference: (reference: Reference) => void;
  onRetry: () => void;
  onRephrase: () => void;
  onChangeSpace: () => void;
  onCopy: () => void;
  onSave: () => void;
  onShare: () => void;
  onReport: () => void;
};

export function MessageBubble(props: Props) {
  const { message } = props;
  return message.role === 'user' ? <UserBubble message={message} onRetry={props.onRetry} /> : <AssistantBubble {...props} />;
}

function UserBubble({ message, onRetry }: { message: ChatMessage; onRetry: () => void }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.userRow}>
      <View style={styles.userBubble}>
        <AppText style={styles.userText}>{message.content}</AppText>
      </View>
      {!message.queued ? (
        <AppText variant="caption" style={styles.time}>
          {formatClock(message.createdAt)}
        </AppText>
      ) : null}
      {message.queued ? (
        <View style={styles.queued} accessibilityLiveRegion="polite">
          <View style={styles.queuedTitleRow}>
            <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
            <AppText variant="caption" style={styles.queuedText}>
              {t.chat.queuedTitle}
            </AppText>
          </View>
          <AppText variant="caption" style={styles.queuedText}>
            {t.chat.queuedMessage}
          </AppText>
        </View>
      ) : null}
      {message.status === 'error' ? (
        <Pressable onPress={onRetry} accessibilityRole="button" style={styles.retryInline}>
          <Ionicons name="refresh" size={16} color={colors.link} />
          <AppText variant="link">{t.chat.retryAnswer}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

function AssistantBubble({
  message,
  isLast,
  saved,
  speaking,
  onSpeak,
  onOpenReference,
  onRetry,
  onRephrase,
  onChangeSpace,
  onCopy,
  onSave,
  onShare,
  onReport,
}: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const waiting = (message.status === 'sending' || message.status === 'streaming') && message.content === '';
  const streaming = message.status === 'streaming';
  const insufficient = message.status === 'insufficient';
  const failed = message.status === 'error';
  const finished = message.status === 'done' || insufficient;
  const [sourcesOpen, setSourcesOpen] = useState(false);

  return (
    <View style={styles.assistantRow}>
      <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no">
        <AppText style={styles.avatarText}>C</AppText>
      </View>
      <View style={styles.assistantBubble}>
        {waiting ? <StreamingDots /> : null}

        {insufficient ? (
          <View style={styles.insufficient} accessibilityRole="alert">
            <Ionicons name="information-circle-outline" size={22} color={colors.info} />
            <AppText style={styles.insufficientText}>{t.chat.insufficient}</AppText>
          </View>
        ) : message.content !== '' ? (
          <MessageText
            content={message.content}
            references={message.references}
            streaming={streaming}
            onMarkerPress={onOpenReference}
          />
        ) : null}

        {!insufficient && message.references.length > 0 ? (
          <>
            <Pressable
              onPress={() => setSourcesOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t.chat.viewSources(message.references.length)}
              style={({ pressed }) => [styles.sourcesButton, pressed && styles.sourcesButtonPressed]}
            >
              <Ionicons name="documents-outline" size={18} color={colors.primaryText} />
              <AppText variant="button" style={styles.sourcesButtonText} numberOfLines={1}>
                {t.chat.viewSources(message.references.length)}
              </AppText>
              <Ionicons name="chevron-up" size={16} color={colors.primaryText} />
            </Pressable>
            <SourcesSheet
              visible={sourcesOpen}
              references={message.references}
              onClose={() => setSourcesOpen(false)}
              onOpen={onOpenReference}
            />
          </>
        ) : null}

        {insufficient && isLast ? (
          <View style={styles.outlineRow}>
            <OutlineButton label={t.chat.rephrase} onPress={onRephrase} />
            <OutlineButton label={t.chat.changeSpace} onPress={onChangeSpace} />
          </View>
        ) : null}

        {failed ? (
          <View style={styles.failure} accessibilityRole="alert">
            <Ionicons name="alert-circle" size={18} color={colors.status.danger.text} />
            <AppText variant="caption" style={styles.failureText}>
              {t.chat.failures[message.failure ?? 'server']}
            </AppText>
            {isLast ? (
              <Pressable onPress={onRetry} accessibilityRole="button" style={styles.retryInline}>
                <Ionicons name="refresh" size={16} color={colors.link} />
                <AppText variant="link">{t.chat.retryAnswer}</AppText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {finished ? (
          <AppText variant="caption" style={styles.timeAssistant}>
            {formatClock(message.createdAt)}
          </AppText>
        ) : null}

        {message.report ? <ReportStatus report={message.report} /> : null}

        {finished && !insufficient ? (
          <MessageActions
            saved={saved}
            speaking={speaking}
            onSpeak={onSpeak}
            onCopy={onCopy}
            onSave={onSave}
            onShare={onShare}
            onReport={onReport}
          />
        ) : null}
      </View>
    </View>
  );
}

function OutlineButton({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.outline, pressed && styles.outlinePressed]}
    >
      <AppText variant="button" style={styles.outlineText}>
        {label}
      </AppText>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  userRow: { alignItems: 'flex-end', gap: 4 },
  userBubble: {
    maxWidth: '85%',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    borderBottomRightRadius: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  userText: { color: colors.white, textAlign: 'left', fontSize: 15, lineHeight: 22 },
  queued: { alignItems: 'flex-end', gap: 2, maxWidth: '85%' },
  queuedTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  time: { color: colors.textMuted, fontSize: 11 },
  timeAssistant: { color: colors.textMuted, fontSize: 11, alignSelf: 'flex-end' },
  queuedText: { color: colors.textSecondary },
  queuedStrong: { color: colors.textSecondary, fontWeight: '700' },
  assistantRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  assistantBubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderTopLeftRadius: 4,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sourcesButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
  sourcesButtonPressed: { backgroundColor: colors.surfaceTint },
  sourcesButtonText: { color: colors.primaryText, flexShrink: 1 },
  insufficient: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  insufficientText: { flex: 1, color: colors.textPrimary, textAlign: 'left', fontSize: 15, lineHeight: 22 },
  outlineRow: { gap: spacing.sm },
  outline: {
    minHeight: 48,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  outlinePressed: { backgroundColor: colors.surfaceTint },
  outlineText: { color: colors.primaryText },
  failure: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.danger.background,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  failureText: { flexShrink: 1, color: colors.status.danger.text },
  retryInline: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
});
