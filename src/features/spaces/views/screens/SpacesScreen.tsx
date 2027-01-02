import { useDrawer } from '@/features/menu';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { useOutboxCounts } from '@/features/offline/viewmodels/useOffline';
import { AppText, BottomTabBar, Screen, ScreenHeader, TAB_BAR_TOTAL_HEIGHT } from '@/shared/ui';
import { spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { toneFor } from '../../utils/folderTone';
import { useSpacesViewModel } from '../../viewmodels/useSpacesViewModel';
import { GroupFilter } from '../components/GroupFilter';
import { SpaceCard } from '../components/SpaceCard';
import { SpacesSkeletonList } from '../components/SpaceCardSkeleton';
import { SpacesEmptyState } from '../components/SpacesEmptyState';
import { SpacesErrorBanner, SpacesErrorState } from '../components/SpacesErrorState';


export function SpacesScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { open: openMenu } = useDrawer();
  const outbox = useOutboxCounts();
  const { spaces, visibleSpaces, groups, group, setGroup, subtitle, isLoading, isRefreshing, error, refresh, retry } = useSpacesViewModel();

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader
        title={t.spaces.title}
        subtitle={subtitle}
        onMenu={openMenu} // CHANGÉ (3/3) : remplace confirmSignOut
        menuLabel={t.spaces.menu}
      />

      {outbox.questions > 0 ? (
        <Pressable
          onPress={() => router.push(routes.pendingQuestions)}
          accessibilityRole="button"
          style={styles.pending}
        >
          <Ionicons name="time-outline" size={18} color={colors.info} />
          <AppText variant="caption" style={styles.pendingText}>
            {t.spaces.pendingBanner(outbox.questions)}
          </AppText>
          <Ionicons name="chevron-forward" size={16} color={colors.info} />
        </Pressable>
      ) : null}

      <View style={styles.body}>
        {isLoading ? (
          <SpacesSkeletonList />
        ) : error && spaces.length === 0 ? (
          <SpacesErrorState kind={error} onRetry={retry} />
        ) : (
          <FlatList
            data={visibleSpaces}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <SpaceCard
                space={item}
                tone={toneFor(index)}
                onPress={() => router.push(routes.spaceDetail(item.id))}
              />
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListHeaderComponent={
              <>
                {error ? <SpacesErrorBanner kind={error} /> : null}
                {groups.length > 0 ? <GroupFilter groups={groups} value={group} onChange={setGroup} /> : null}
              </>
            }
            ListEmptyComponent={
              group ? <AppText style={styles.groupEmpty}>{t.groups.empty(group)}</AppText> : <SpacesEmptyState />
            }
            contentContainerStyle={visibleSpaces.length === 0 ? styles.emptyContent : styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={refresh}
                colors={[colors.primaryText]}
                tintColor={colors.primaryText}
              />
            }
          />
        )}
      </View>

      <BottomTabBar active="spaces" />
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  body: { flex: 1 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.peach, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2 },
  pendingText: { flex: 1, textAlign: 'left', color: colors.info, fontWeight: '600' },
  list: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: TAB_BAR_TOTAL_HEIGHT + spacing.xl,
  },
  emptyContent: { flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  separator: { height: spacing.md },
  groupEmpty: { textAlign: 'center', color: colors.textSecondary, padding: spacing.lg },
});
