import { fr } from '@/i18n';
import { AppText, Card } from '@/shared/ui';
import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { SearchResult } from '../../models/search.types';
import { HighlightedText } from './HighlightedText';

type Props = { result: SearchResult; query: string; onPress: () => void };

// Une carte par passage trouvé : document, espace, page et extrait avec le mot surligné.
export function SearchResultCard({ result, query, onPress }: Props) {
  const isImage = result.kind === 'image' && (result.type === 'passage' || result.type === 'document');
  const label = result.page === null ? result.title : `${result.title}, ${fr.search.page(result.page)}`;
  const icon: ComponentProps<typeof Ionicons>['name'] =
    result.type === 'conversation'
      ? 'chatbubbles-outline'
      : result.type === 'message'
        ? 'chatbubble-ellipses-outline'
        : result.type === 'reference'
          ? 'bookmark-outline'
          : isImage
            ? 'image-outline'
            : 'document-text-outline';
  const typeLabel = result.type === 'passage' || result.type === 'document' ? null : fr.search.kinds[result.type];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <View style={styles.iconBox}>
            <Ionicons name={icon} size={20} color={colors.primary} />
          </View>
          <View style={styles.titleBlock}>
            <AppText style={styles.name} numberOfLines={2}>
              {result.title}
            </AppText>
            {typeLabel || result.spaceName ? (
              <AppText variant="caption" style={styles.space} numberOfLines={1}>
                {[typeLabel, result.spaceName].filter(Boolean).join(' · ')}
              </AppText>
            ) : null}
          </View>
          {result.page !== null ? (
            <View style={styles.pageBadge}>
              <AppText style={styles.pageText}>{fr.search.page(result.page)}</AppText>
            </View>
          ) : null}
        </View>

        {result.excerpt ? <HighlightedText text={result.excerpt} query={query} style={styles.excerpt} /> : null}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.9 },
  card: { gap: spacing.sm, padding: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  space: { color: colors.textSecondary },
  pageBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.proof,
  },
  pageText: { fontSize: 12, fontWeight: '600', color: colors.textPrimary },
  excerpt: { fontSize: 14, lineHeight: 20, color: colors.textPrimary },
});
