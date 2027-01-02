import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { formatShort } from '@/shared/utils/dates';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { HistoryItem, HistoryKind } from '../../models/history.types';

const ICONS: Record<HistoryKind, keyof typeof Ionicons.glyphMap> = {
  conversation: 'chatbubble-ellipses-outline',
  document: 'document-text-outline',
  search: 'search-outline',
  scan: 'scan-outline',
  qr: 'qr-code-outline',
};

type Props = { item: HistoryItem; onPress: () => void; onMore: () => void };

export function HistoryRow({ item, onPress, onMore }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const title = item.kind === 'search' ? t.history.searchFor(item.title) : item.title;
  const when = formatShort(item.at);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t.history.kinds[item.kind]}, ${title}, ${when}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Ionicons name={ICONS[item.kind]} size={20} color={colors.primaryText} />
      </View>
      <View style={styles.texts}>
        <AppText style={styles.title} numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" style={styles.sub} numberOfLines={1}>
          {[t.history.kinds[item.kind], item.subtitle].filter(Boolean).join(' · ')}
        </AppText>
      </View>
      <View style={styles.side}>
        <AppText variant="caption" style={styles.time}>
          {when}
        </AppText>
        {item.kind !== 'conversation' ? (
          <Pressable onPress={onMore} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.history.options}>
            <Ionicons name="ellipsis-horizontal" size={18} color={colors.iconInactive} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm + 4,
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pressed: { opacity: 0.85 },
    icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
    texts: { flex: 1, gap: 2 },
    title: { textAlign: 'left', color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
    sub: { textAlign: 'left', color: colors.textSecondary, fontSize: 12 },
    side: { alignItems: 'flex-end', gap: 6 },
    time: { color: colors.textSecondary, fontSize: 11 },
  });
