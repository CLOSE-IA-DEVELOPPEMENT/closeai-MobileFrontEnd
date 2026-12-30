import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, softShadow, spacing, useThemedStyles, type ThemeColors } from '@/themes';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Conversation } from '../../models/chat.types';
import { formatTime } from '../../utils/groupByDate';

type Props = { conversation: Conversation; onPress: () => void; onLongPress: () => void };

// Une conversation : avatar « C », titre, heure, aperçu sur 2 lignes, pastille de l'espace.
export function ConversationCard({ conversation, onPress, onLongPress }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={t.chat.cardLabel(conversation.title, conversation.spaceName)}
      accessibilityHint="Appui long pour les options"
      accessibilityActions={[{ name: 'longpress', label: 'Options' }]}
      onAccessibilityAction={onLongPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.avatar}>
        <AppText style={styles.avatarText}>C</AppText>
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <AppText variant="button" numberOfLines={1} style={styles.title}>
            {conversation.title}
          </AppText>
          <AppText variant="caption" style={styles.time}>
            {formatTime(conversation.updatedAt)}
          </AppText>
        </View>
        <AppText variant="caption" numberOfLines={2} style={styles.preview}>
          {conversation.lastMessagePreview ?? t.chat.noPreview}
        </AppText>
        {conversation.spaceName ? (
          <View style={styles.chip}>
            <AppText variant="caption" numberOfLines={1} style={styles.chipText}>
              {conversation.spaceName}
            </AppText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    minHeight: 56,
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...softShadow,
  },
  pressed: { opacity: 0.85 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 18 },
  body: { flex: 1, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, color: colors.textPrimary, fontWeight: '700' },
  time: { color: colors.textMuted },
  preview: { color: colors.textSecondary, lineHeight: 18 },
  chip: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    backgroundColor: colors.peach,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 2,
  },
  chipText: { color: colors.info, fontWeight: '600', fontSize: 12 },
});
