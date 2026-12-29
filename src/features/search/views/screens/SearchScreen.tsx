import { refreshConnection } from '@/features/connection';
import { useDrawer } from '@/features/menu';
import { fr } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, BottomTabBar, Screen, ScreenHeader, TAB_BAR_TOTAL_HEIGHT } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { SearchResult } from '../../models/search.types';
import { useSearchViewModel, type TypeFilter } from '../../viewmodels/useSearchViewModel';
import { RecentSearches } from '../components/RecentSearches';
import { SearchResultCard } from '../components/SearchResultCard';
import { SpaceFilterChips } from '../components/SpaceFilterChips';

export function SearchScreen() {
  const router = useRouter();
  const { open: openMenu } = useDrawer();
  const vm = useSearchViewModel();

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

    const failure = vm.status === 'error' ? (vm.errorKind ?? 'unknown') : vm.results.length === 0 ? vm.serverError : null;
    if (failure) {
      const message = fr.search.errors[failure];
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
          <View style={styles.headerBlock}>
            <AppText variant="caption" style={styles.count}>
              {fr.search.resultsCount(vm.results.length)}
            </AppText>
            {vm.fromDevice ? (
              <View style={styles.deviceNote} accessibilityLiveRegion="polite">
                <Ionicons name="phone-portrait-outline" size={14} color={colors.info} />
                <AppText variant="caption" style={styles.deviceNoteText}>
                  {vm.offline || vm.serverError === 'network' ? fr.search.offlineNote : fr.search.serverUnavailableNote}
                </AppText>
              </View>
            ) : null}
          </View>
        }
        onEndReached={vm.loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={vm.isLoadingMore ? <ActivityIndicator color={colors.primary} style={styles.more} /> : null}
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
      <ScreenHeader title={fr.search.title} subtitle={fr.search.subtitle} onMenu={openMenu} menuLabel={fr.search.menu} />

      {vm.nothingToSearch ? (
        <View style={styles.offlineEmpty}>
          <View style={styles.bigIcon}>
            <Ionicons name="cloud-offline-outline" size={44} color={colors.iconInactive} />
          </View>
          <AppText style={styles.offlineTitle}>{fr.search.noConnectionTitle}</AppText>
          <AppText variant="body" style={styles.hintMessage}>{fr.search.noConnectionMessage}</AppText>
          <Pressable
            onPress={async () => {
              await refreshConnection();
              vm.retry();
            }}
            accessibilityRole="button"
            style={styles.retryWide}
          >
            <Ionicons name="refresh" size={16} color={colors.white} />
            <AppText style={styles.retryText}>{fr.search.retry}</AppText>
          </Pressable>
          <Pressable onPress={() => router.push(routes.offlineSync)} accessibilityRole="button" style={styles.outlineWide}>
            <Ionicons name="cloud-done-outline" size={16} color={colors.primary} />
            <AppText style={styles.outlineText}>{fr.search.viewOffline}</AppText>
          </Pressable>
        </View>
      ) : (
        <>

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
      <TypeChips value={vm.typeFilter} onChange={vm.setTypeFilter} />

      <View style={styles.body}>{body()}</View>
        </>
      )}

      <BottomTabBar active="search" />
    </Screen>
  );
}

const TYPE_OPTIONS: TypeFilter[] = ['all', 'documents', 'chats'];

function TypeChips({ value, onChange }: { value: TypeFilter; onChange: (value: TypeFilter) => void }) {
  return (
    <View style={styles.typeRow} accessibilityRole="radiogroup">
      {TYPE_OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[styles.typeChip, selected && styles.typeChipOn]}
          >
            <AppText style={[styles.typeLabel, selected && styles.typeLabelOn]}>{fr.search.types[option]}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  headerBlock: { gap: spacing.xs, marginBottom: spacing.sm },
  deviceNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.sm },
  deviceNoteText: { flex: 1, textAlign: 'left', color: colors.info, fontWeight: '600' },
  more: { marginVertical: spacing.md },
  typeRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  typeChip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.neutralSurface },
  typeChipOn: { backgroundColor: colors.primary },
  typeLabel: { fontSize: 13, color: colors.textPrimary },
  typeLabelOn: { color: colors.white, fontWeight: '600' },
  offlineEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg, paddingBottom: TAB_BAR_TOTAL_HEIGHT + spacing.lg },
  bigIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  offlineTitle: { fontSize: 22, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  retryWide: { alignSelf: 'stretch', minHeight: 52, borderRadius: radius.pill, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  outlineWide: { alignSelf: 'stretch', minHeight: 52, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  outlineText: { color: colors.primary, fontWeight: '600' },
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
