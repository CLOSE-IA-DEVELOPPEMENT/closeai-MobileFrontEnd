import { refreshConnection } from '@/features/connection';
import { useDrawer } from '@/features/menu';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, BottomTabBar, Screen, ScreenHeader, TAB_BAR_TOTAL_HEIGHT } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { SearchResult } from '../../models/search.types';
import { useSearchViewModel } from '../../viewmodels/useSearchViewModel';
import { RecentSearches } from '../components/RecentSearches';
import { SearchResultCard } from '../components/SearchResultCard';
import { FilterDropdowns } from '../components/FilterDropdowns';
import { ResultsSkeleton } from '../components/ResultsSkeleton';

export function SearchScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { open: openMenu } = useDrawer();
  const params = useLocalSearchParams<{ q?: string }>();
  const vm = useSearchViewModel(typeof params.q === 'string' ? params.q : '');

  const openResult = (result: SearchResult) => {
    if (result.type === 'conversation' || result.type === 'message') {
      if (result.conversationId) router.push(routes.conversation(result.conversationId));
    } else if (result.type === 'reference') {
      router.push(routes.reference(result.documentId));
    } else {
      router.push(
        routes.document({
          documentId: result.documentId,
          spaceId: result.spaceId,
          name: result.title,
          kind: result.kind,
          page: result.page,
          version: result.version,
          marker: null,
          excerpt: result.excerpt || null,
        }),
      );
    }
  };

  const body = () => {
    if (vm.isIdle) {
      return vm.recent.length > 0 ? (
        <RecentSearches items={vm.recent} onSelect={vm.setQuery} onClear={vm.clearHistory} />
      ) : (
        <View style={styles.centered}>
          <AppText style={styles.hintTitle}>{t.search.hintTitle}</AppText>
          <AppText variant="body" style={styles.hintMessage}>{t.search.hintMessage}</AppText>
        </View>
      );
    }

    if (vm.status === 'loading') return <ResultsSkeleton />;

    const failure = vm.status === 'error' ? (vm.errorKind ?? 'unknown') : vm.results.length === 0 ? vm.serverError : null;
    if (failure) {
      const message = t.search.errors[failure];
      return (
        <View style={styles.centered}>
          <AppText variant="body" style={styles.hintMessage}>{message}</AppText>
          <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retry}>
            <AppText style={styles.retryText}>{t.search.retry}</AppText>
          </Pressable>
        </View>
      );
    }

    if (vm.results.length === 0) {
      return (
        <View style={styles.centered}>
          <AppText style={styles.hintTitle}>{t.search.noResultsTitle(vm.searchedTerm)}</AppText>
          <AppText variant="body" style={styles.hintMessage}>{t.search.noResultsMessage}</AppText>
        </View>
      );
    }

    return (
      <FlatList
        data={vm.results}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <AppText variant="caption" style={styles.count}>
              {t.search.resultsCount(vm.results.length)}
            </AppText>
            {vm.fromDevice ? (
              <View style={styles.deviceNote} accessibilityLiveRegion="polite">
                <Ionicons name="phone-portrait-outline" size={14} color={colors.info} />
                <AppText variant="caption" style={styles.deviceNoteText}>
                  {vm.offline || vm.serverError === 'network' ? t.search.offlineNote : t.search.serverUnavailableNote}
                </AppText>
              </View>
            ) : null}
          </View>
        }
        onEndReached={vm.loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={vm.isLoadingMore ? <ActivityIndicator color={colors.primaryText} style={styles.more} /> : undefined}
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
      <ScreenHeader title={t.search.title} subtitle={t.search.subtitle} onMenu={openMenu} menuLabel={t.search.menu} />

      {vm.nothingToSearch ? (
        <View style={styles.offlineEmpty}>
          <View style={styles.bigIcon}>
            <Ionicons name="cloud-offline-outline" size={44} color={colors.iconInactive} />
          </View>
          <AppText style={styles.offlineTitle}>{t.search.noConnectionTitle}</AppText>
          <AppText variant="body" style={styles.hintMessage}>{t.search.noConnectionMessage}</AppText>
          <Pressable
            onPress={async () => {
              await refreshConnection();
              vm.retry();
            }}
            accessibilityRole="button"
            style={styles.retryWide}
          >
            <Ionicons name="refresh" size={16} color={colors.white} />
            <AppText style={styles.retryText}>{t.search.retry}</AppText>
          </Pressable>
          <Pressable onPress={() => router.push(routes.offlineSync)} accessibilityRole="button" style={styles.outlineWide}>
            <Ionicons name="cloud-done-outline" size={16} color={colors.primaryText} />
            <AppText style={styles.outlineText}>{t.search.viewOffline}</AppText>
          </Pressable>
        </View>
      ) : (
        <>

          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={20} color={colors.primaryText} />
              <TextInput
                value={vm.query}
                onChangeText={vm.setQuery}
                placeholder={t.search.placeholder}
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                returnKeyType="search"
                autoCorrect={false}
                accessibilityLabel={t.search.placeholder}
              />
              {vm.query.length > 0 ? (
                <Pressable onPress={() => vm.setQuery('')} accessibilityRole="button" accessibilityLabel={t.search.clear} hitSlop={8}>
                  <Ionicons name="close" size={20} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </View>
          </View>

          <FilterDropdowns
            spaces={vm.spaces}
            spaceId={vm.spaceId}
            onSpace={vm.setSpaceId}
            format={vm.formatFilter}
            onFormat={vm.setFormatFilter}
            type={vm.typeFilter}
            onType={vm.setTypeFilter}
          />

          <View style={styles.body}>{body()}</View>
        </>
      )}

      <BottomTabBar active="search" />
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  headerBlock: { gap: spacing.xs, marginBottom: spacing.sm },
  deviceNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.sm },
  deviceNoteText: { flex: 1, textAlign: 'left', color: colors.info, fontWeight: '600' },
  more: { marginVertical: spacing.md },
  offlineEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg, paddingBottom: TAB_BAR_TOTAL_HEIGHT + spacing.lg },
  bigIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  offlineTitle: { fontSize: 22, fontWeight: '700', color: colors.primaryText, textAlign: 'center' },
  retryWide: { alignSelf: 'stretch', minHeight: 52, borderRadius: radius.pill, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  outlineWide: { alignSelf: 'stretch', minHeight: 52, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.primaryText, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  outlineText: { color: colors.primaryText, fontWeight: '600' },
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
