import { useStrings } from '@/i18n';
import { AppText, GroupTags } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { DocumentItem } from '../../models/document.type';
import { formatDate, formatFileSize } from '../../utils/format';
import { StatusBadge } from './StatusBadge';

type Props = { item: DocumentItem; onPress?: (item: DocumentItem) => void };

export function DocumentRow({ item, onPress }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const isImage = item.mimeType.startsWith('image/');
  const statusLabel = t.documents.status[item.status];
  // Un document encore en traitement ou en erreur n'est pas encore lisible.
  const metaLine = [item.author ? t.documents.byAuthor(item.author) : null, item.documentDate ? formatDate(item.documentDate) : null]
    .filter(Boolean)
    .join(' · ');
  const canOpen = item.status === 'available' && Boolean(onPress);

  return (
    <Pressable
      onPress={canOpen ? () => onPress?.(item) : undefined}
      disabled={!canOpen}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessible
      accessibilityRole={canOpen ? 'button' : undefined}
      accessibilityLabel={`${item.name}, ${t.documents.statusLabel} : ${statusLabel}${metaLine ? `, ${metaLine}` : ''}${item.groups?.length ? `, ${t.groups.label(item.groups.join(', '))}` : ''}`}
      accessibilityHint={canOpen ? t.documents.openHint : undefined}
    >
      <View style={[styles.icon, isImage && styles.iconImage]}>
        <Ionicons
          name={isImage ? 'image-outline' : 'document-text-outline'}
          size={22}
          color={isImage ? colors.onAccent : colors.primaryText}
        />
      </View>
      <View style={styles.texts}>
        <AppText variant="button" numberOfLines={1} ellipsizeMode="middle">
          {item.name}
        </AppText>
        <AppText variant="caption">
          {formatFileSize(item.sizeBytes)} · {formatDate(item.createdAt)}
        </AppText>
        {metaLine ? (
          <AppText variant="caption" numberOfLines={1}>
            {metaLine}
          </AppText>
        ) : null}
        {item.tags?.length ? (
          <AppText variant="caption" numberOfLines={1} style={styles.tags}>
            {item.tags.map((tag) => `#${tag}`).join('  ')}
          </AppText>
        ) : null}
        <GroupTags names={item.groups ?? []} max={2} />
        <StatusBadge status={item.status} />
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.75 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    // PDF : tuile pêche et icône bordeaux. Image : tuile jaune et icône bordeaux très foncé.
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImage: { backgroundColor: colors.proof },
  pressed: { opacity: 0.9 },
  texts: { flex: 1, gap: spacing.xs },
  tags: { color: colors.primaryText },
});
