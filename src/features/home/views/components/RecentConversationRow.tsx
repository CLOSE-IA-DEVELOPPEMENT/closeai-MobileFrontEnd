import { useStrings } from '@/i18n';
import { formatTime, type Conversation } from '@/features/chat';
import { AppText, Card } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = { conversation: Conversation; onPress: () => void };

// Ligne « Reprendre une discussion » : titre, dernier message et heure.
export function RecentConversationRow({ conversation, onPress }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const subtitle = conversation.lastMessagePreview ?? conversation.spaceName ?? t.chat.noPreview;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.chat.cardLabel(conversation.title, conversation.spaceName)}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card style={styles.card}>
        <View style={styles.tile}>
          <Ionicons name="chatbubble-ellipses-outline" size={22} color={colors.primaryText} />
        </View>
        <View style={styles.texts}>
          <View style={styles.top}>
            <AppText variant="button" numberOfLines={1} style={styles.title}>
              {conversation.title}
            </AppText>
            <AppText variant="caption" style={styles.time}>
              {formatTime(conversation.updatedAt)}
            </AppText>
          </View>
          <AppText variant="caption" numberOfLines={1}>
            {subtitle}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.iconInactive} />
      </Card>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  pressed: { opacity: 0.9 },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 20 },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.peach,
  },
  texts: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, color: colors.primaryPressed },
  time: { color: colors.textMuted },
});
