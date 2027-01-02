import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import type { DocumentItem, DocumentsErrorKind } from '../../models/document.type';
import { useDocumentListViewModel } from '../../viewmodels/useDocumentListViewModel';
import { DocumentRow } from './DocumentRow';
import { routes } from '@/shared/navigation/routes';
import { useRouter } from 'expo-router';

type Props = {
  spaceId: string;
  canImport?: boolean;
  onOpenDocument?: (item: DocumentItem) => void;
};

function ErrorMessage({ kind }: { kind: DocumentsErrorKind }) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.error} accessibilityRole="alert">
      <AppText variant="caption" style={styles.errorText}>
        {t.documents.errors[kind]}
      </AppText>
    </View>
  );
}

export function DocumentList({ spaceId, canImport = true }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { items, isLoading, isRefreshing, error, refresh, retry } =
    useDocumentListViewModel(spaceId);

  const openDocument = (item: DocumentItem) =>
    router.push(
      routes.document({
        documentId: item.id,
        spaceId: item.spaceId,
        name: item.name,
        kind: item.mimeType.startsWith('image/') ? 'image' : 'pdf',
        page: null,
        version: null,
      }),
    );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primaryText} accessibilityLabel={t.documents.loading} />
      </View>
    );
  }

  // Erreur sans aucun document à montrer : message plein écran avec « Réessayer ».
  if (error && items.length === 0) {
    return (
      <View style={styles.center}>
        <ErrorMessage kind={error} />
        <Pressable onPress={retry} accessibilityRole="button" style={styles.retry}>
          <AppText variant="link">{t.documents.retry}</AppText>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <DocumentRow item={item} onPress={openDocument} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      contentContainerStyle={items.length === 0 ? styles.emptyContent : styles.content}
      // Erreur alors qu'on a déjà une liste : bandeau au-dessus, la liste reste visible.
      ListHeaderComponent={error ? <ErrorMessage kind={error} /> : undefined}
      ListEmptyComponent={
        <View style={styles.center}>
          <Ionicons name="folder-open-outline" size={40} color={colors.iconInactive} />
          <AppText variant="button">{t.documents.empty}</AppText>
          <AppText variant="caption">
            {canImport ? t.documents.emptyHint : t.documents.emptyHintReadOnly}
          </AppText>
        </View>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          colors={[colors.primaryText]}
          tintColor={colors.primaryText}
        />
      }
    />
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  list: { flex: 1 },
  content: { padding: spacing.md },
  emptyContent: { flexGrow: 1, justifyContent: 'center', padding: spacing.md },
  separator: { height: spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  error: {
    backgroundColor: colors.dangerSurface,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  errorText: { color: colors.danger, textAlign: 'center' },
  retry: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
});
