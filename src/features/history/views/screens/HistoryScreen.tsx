import { BottomSheet, SheetRow } from '@/features/chat/views/components/BottomSheet';
import { useDrawer } from '@/features/menu';
import { useStrings } from '@/i18n';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, View } from 'react-native';
import { useHistoryViewModel } from '../../viewmodels/useHistoryViewModel';
import { HistoryRow } from '../components/HistoryRow';

const FILTERS = ['all', 'conversation', 'document', 'search', 'scan'] as const;

// « Historique » : conversations, documents ouverts, recherches et scans, regroupés par jour.
export function HistoryScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { open: openMenu } = useDrawer();
  const vm = useHistoryViewModel();

  const body = () => {
    if (vm.status === 'loading') {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryText} />
        </View>
      );
    }
    if (vm.status === 'error') {
      return (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.textSecondary} />
          <AppText style={styles.emptyMessage}>{t.history.loadError}</AppText>
          <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retry}>
            <AppText variant="button" style={styles.retryText}>
              {t.history.retry}
            </AppText>
          </Pressable>
        </View>
      );
    }
    if (vm.total === 0) {
      return (
        <View style={styles.center}>
          <View style={styles.emptyIcon}>
            <Ionicons name="time-outline" size={32} color={colors.primaryText} />
          </View>
          <AppText variant="title" style={styles.emptyTitle}>
            {vm.filter === 'all' ? t.history.emptyTitle : t.history.emptyFiltered}
          </AppText>
          {vm.filter === 'all' ? <AppText style={styles.emptyMessage}>{t.history.emptyMessage}</AppText> : null}
        </View>
      );
    }
    return (
      <SectionList
        sections={vm.sections.map((section) => ({ key: section.key, data: section.items }))}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.primaryText} colors={[colors.primaryText]} />}
        renderSectionHeader={({ section }) => (
          <AppText variant="caption" accessibilityRole="header" style={styles.group}>
            {t.history.groups[section.key as 'today' | 'yesterday' | 'week' | 'earlier'].toUpperCase()}
          </AppText>
        )}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        renderItem={({ item }) => <HistoryRow item={item} onPress={() => vm.open(item)} onMore={() => vm.openMenu(item)} />}
      />
    );
  };

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader
        title={t.history.title}
        subtitle={t.history.subtitle(vm.total)}
        onMenu={openMenu}
        menuLabel={t.history.menu}
        right={
          vm.hasActivity ? (
            <Pressable onPress={() => void vm.clearAll()} accessibilityRole="button" accessibilityLabel={t.history.clear} style={styles.clear}>
              <Ionicons name="trash-outline" size={18} color={colors.onBand} />
              <AppText variant="caption" style={styles.clearText}>
                {t.history.clear}
              </AppText>
            </Pressable>
          ) : undefined
        }
      />
      <View style={styles.filtersWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((key) => {
            const on = vm.filter === key;
            return (
              <Pressable
                key={key}
                onPress={() => vm.setFilter(key)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.chip, on && styles.chipOn]}
              >
                <AppText style={[styles.chipText, on && styles.chipTextOn]}>{t.history.filters[key]}</AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <View style={styles.body}>{body()}</View>

      <BottomSheet visible={vm.menuItem !== null} title={vm.menuItem?.title} onClose={vm.closeMenu}>
        {vm.menuItem ? (
          <SheetRow
            label={t.history.remove}
            danger
            icon={<Ionicons name="trash-outline" size={20} color={colors.dangerFill} />}
            onPress={() => void vm.remove(vm.menuItem!)}
          />
        ) : null}
      </BottomSheet>

      <BottomSheet visible={vm.scanItem !== null} title={vm.scanItem?.title} onClose={vm.closeScan}>
        {vm.scanItem?.target.type === 'scan' ? (
          <ScrollView style={styles.scanBody}>
            <AppText style={styles.scanText}>{vm.scanItem.target.summary}</AppText>
            {vm.scanItem.target.keyPoints.map((point) => (
              <AppText key={point} style={styles.scanPoint}>
                {'•  ' + point}
              </AppText>
            ))}
          </ScrollView>
        ) : vm.scanItem?.target.type === 'qr' ? (
          <AppText style={styles.scanText} selectable>
            {vm.scanItem.target.payload}
          </AppText>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    body: { flex: 1 },
    list: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
    gap: { height: spacing.sm },
    group: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 1, textAlign: 'left', marginTop: spacing.md, marginBottom: spacing.sm, paddingHorizontal: 4 },
    filtersWrap: { flexGrow: 0 },
    filters: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, gap: spacing.sm },
    chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
    chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { color: colors.textPrimary, fontSize: 13 },
    chipTextOn: { color: colors.onPrimary, fontWeight: '700' },
    clear: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.18)' },
    clearText: { color: colors.onBand },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
    emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
    emptyTitle: { textAlign: 'center', color: colors.textPrimary },
    emptyMessage: { textAlign: 'center', color: colors.textSecondary },
    retry: { marginTop: spacing.sm, minHeight: 44, paddingHorizontal: 24, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    retryText: { color: colors.onPrimary },
    scanBody: { maxHeight: 360 },
    scanText: { color: colors.textPrimary, textAlign: 'left', marginBottom: spacing.sm },
    scanPoint: { color: colors.textPrimary, textAlign: 'left', marginBottom: 6 },
  });
