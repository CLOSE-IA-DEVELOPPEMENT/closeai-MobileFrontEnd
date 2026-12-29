import { fr } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, BottomTabBar, Screen, ScreenHeader, TAB_BAR_TOTAL_HEIGHT } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSearchViewModel } from '../../viewmodels/useSearchViewModel';
import { RecentSearches } from '../components/RecentSearches';
import { SearchResultCard } from '../components/SearchResultCard';
import { SpaceFilterChips } from '../components/SpaceFilterChips';

export function SearchScreen() {
  const router = useRouter();
  const vm = useSearchViewModel();

  const openResult = (result: (typeof vm.results)[number]) => {
    router.push(
      routes.document({
        documentId: result.documentId,
        spaceId: result.spaceId,
        name: result.documentName,
        kind: result.kind,
        page: result.page,
        version: result.version,
        marker: null,
        excerpt: result.excerpt,
      }),
    );
  };

  const body = () => {
    if (vm.isIdle) {
      return vm.recent.length > 0 ? (
        <RecentSearches items={vm.recent} onSelect={vm.setQuery} onClear={vm.clearHistory} />
      ) : (
        <View style={styles.centered}>
          <AppText style={styles.hintTitle}>{fr.search.hintTitle}</AppText>
          <AppText variant="body" style={styles.hintMessage}>{fr.search.hintMessage}</AppText>
        </View>
      );
    }

    if (vm.status === 'loading') {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="caption" style={styles.hintMessage}>{fr.search.loading}</AppText>
        </View>
      );
    }

    if (vm.status === 'error') {
      const message = fr.search.errors[vm.errorKind ?? 'unknown'];
      return (
        <View style={styles.centered}>
          <AppText variant="body" style={styles.hintMessage}>{message}</AppText>
          <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retry}>
            <AppText style={styles.retryText}>{fr.search.retry}</AppText>
          </Pressable>
        </View>
      );
    }

    if (vm.results.length === 0) {
      return (
        <View style={styles.centered}>
          <AppText style={styles.hintTitle}>{fr.search.noResultsTitle(vm.searchedTerm)}</AppText>
          <AppText variant="body" style={styles.hintMessage}>{fr.search.noResultsMessage}</AppText>
        </View>
      );
    }

    return (
      <FlatList
        data={vm.results}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <AppText variant="caption" style={styles.count}>
            {fr.search.resultsCount(vm.results.length)}
          </AppText>
        }
        renderItem={({ item }) => (
          <SearchResultCard result={item} query={vm.searchedTerm} onPress={() => openResult(item)} />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      />
    );
  };

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader title={fr.search.title} subtitle={fr.search.subtitle} />

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color={colors.primary} />
          <TextInput
            value={vm.query}
            onChangeText={vm.setQuery}
            placeholder={fr.search.placeholder}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel={fr.search.placeholder}
          />
          {vm.query.length > 0 ? (
            <Pressable onPress={() => vm.setQuery('')} accessibilityRole="button" accessibilityLabel={fr.search.clear} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <SpaceFilterChips spaces={vm.spaces} value={vm.spaceId} onChange={vm.setSpaceId} />

      <View style={styles.body}>{body()}</View>

      <BottomTabBar active="search" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { paddingHorizontal: spacing.md, paddingTop: spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, fontSize: 15, color: colors.textPrimary, paddingVertical: 0 },
  body: { flex: 1 },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: TAB_BAR_TOTAL_HEIGHT + spacing.xl,
  },
  count: { color: colors.textSecondary, marginBottom: spacing.sm },
  separator: { height: spacing.md },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.xl },
  hintTitle: { fontSize: 17, fontWeight: '600', color: colors.textPrimary, textAlign: 'center' },
  hintMessage: { color: colors.textSecondary, textAlign: 'center' },
  retry: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  retryText: { color: colors.white, fontWeight: '600' },
});
