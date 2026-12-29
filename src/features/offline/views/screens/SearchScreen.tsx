import { useDrawer } from '@/features/menu';
import { refreshConnection } from '@/features/connection';
import { fr } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, BottomTabBar, Screen, ScreenHeader, TAB_BAR_TOTAL_HEIGHT } from '@/shared/ui';
import { colors, fontFamilyFor, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import type { SearchHit, SearchKind } from '../../models/offline.types';
import { useSearchViewModel } from '../../viewmodels/useSearchViewModel';
import { Highlighted } from '../components/Highlighted';

const ICON: Record<SearchKind, ComponentProps<typeof Ionicons>['name']> = {
  document: 'document-text-outline',
  conversation: 'chatbubbles-outline',
  message: 'chatbubble-ellipses-outline',
  reference: 'bookmark-outline',
};

// Onglet « Recherche » : documents, conversations, réponses et sources déjà synchronisés.
export function SearchScreen() {
  const router = useRouter();
  const { open: openMenu } = useDrawer();
  const vm = useSearchViewModel();
  const offline = vm.connection === 'offline';
  const nothingToSearch = offline && vm.hasContent === false;

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader title={fr.search.title} onMenu={openMenu} menuLabel={fr.search.menu} />

      {nothingToSearch ? (
        <View style={styles.center}>
          <View style={styles.bigIcon}>
            <Ionicons name="cloud-offline-outline" size={44} color={colors.iconInactive} />
          </View>
          <AppText variant="title" style={styles.centerTitle}>
            {fr.search.noConnectionTitle}
          </AppText>
          <AppText style={styles.centerMessage}>{fr.search.noConnectionMessage}</AppText>
          <Pressable
            onPress={async () => {
              await refreshConnection();
              void vm.recheck();
            }}
            accessibilityRole="button"
            style={styles.primary}
          >
            <Ionicons name="refresh" size={16} color={colors.white} />
            <AppText variant="button" style={styles.primaryText}>
              {fr.search.retry}
            </AppText>
          </Pressable>
          <Pressable onPress={() => router.push(routes.offlineSync)} accessibilityRole="button" style={styles.outline}>
            <Ionicons name="cloud-done-outline" size={16} color={colors.primary} />
            <AppText variant="button" style={styles.outlineText}>
              {fr.search.viewOffline}
            </AppText>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.searchWrap}>
            <View style={styles.inputBox}>
              <Ionicons name="search-outline" size={20} color={colors.primary} />
              <TextInput
                value={vm.query}
                onChangeText={vm.setQuery}
                placeholder={fr.search.placeholder}
                placeholderTextColor={colors.textMuted}
                returnKeyType="search"
                autoCorrect={false}
                accessibilityLabel={fr.search.placeholder}
                style={styles.input}
              />
              {vm.searching ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : vm.query.length > 0 ? (
                <Pressable onPress={() => vm.setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel={fr.search.clear}>
                  <Ionicons name="close-circle" size={20} color={colors.iconInactive} />
                </Pressable>
              ) : null}
            </View>
            <AppText variant="caption" style={styles.scopeNote}>
              {offline ? fr.search.offlineNote : fr.search.scopeNote}
            </AppText>
          </View>

          <ScrollView contentContainerStyle={styles.results} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {vm.isTooShort ? (
              <Empty icon="search-outline" title={fr.search.emptyTitle} message={fr.search.emptyMessage} />
            ) : vm.groups.length === 0 && !vm.searching ? (
              <Empty icon="file-tray-outline" title={fr.search.noResultsTitle(vm.query.trim())} message={fr.search.noResultsMessage} />
            ) : (
              vm.groups.map((group) => (
                <View key={group.kind} style={styles.group}>
                  <AppText variant="caption" style={styles.groupTitle}>
                    {fr.search.kinds[group.kind].toUpperCase()}
                  </AppText>
                  {group.hits.map((hit) => (
                    <HitRow key={`${hit.kind}:${hit.refId}`} hit={hit} onPress={() => void vm.open(hit)} />
                  ))}
                </View>
              ))
            )}
          </ScrollView>
        </>
      )}

      <BottomTabBar active="search" />
    </Screen>
  );
}

function HitRow({ hit, onPress }: { hit: SearchHit; onPress: () => void }) {
  const showSnippet = hit.snippet.trim() !== '' && hit.kind !== 'document';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={fr.search.resultLabel(fr.search.kinds[hit.kind], hit.title.replace(/[\u0001\u0002]/g, ''))}
      style={({ pressed }) => [styles.hit, pressed && styles.pressed]}
    >
      <View style={styles.hitIcon}>
        <Ionicons name={ICON[hit.kind]} size={20} color={colors.primary} />
      </View>
      <View style={styles.hitBody}>
        <AppText numberOfLines={1} style={styles.hitTitle}>
          {hit.title}
        </AppText>
        {showSnippet ? (
          <Highlighted text={hit.snippet} style={styles.hitSnippet} />
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.iconInactive} />
    </Pressable>
  );
}

function Empty({ icon, title, message }: { icon: ComponentProps<typeof Ionicons>['name']; title: string; message: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={30} color={colors.primary} />
      </View>
      <AppText variant="title" style={styles.emptyTitle}>
        {title}
      </AppText>
      <AppText>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: { paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.xs },
  inputBox: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, fontSize: 15, color: colors.textPrimary, fontFamily: fontFamilyFor('400'), paddingVertical: 10 },
  scopeNote: { textAlign: 'left', color: colors.textSecondary, paddingHorizontal: spacing.sm },
  results: { padding: spacing.md, paddingBottom: TAB_BAR_TOTAL_HEIGHT + spacing.xl, flexGrow: 1 },
  group: { marginBottom: spacing.md, gap: spacing.xs },
  groupTitle: { textAlign: 'left', color: colors.textSecondary, fontWeight: '700', letterSpacing: 0.8, marginBottom: 2 },
  hit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
  },
  pressed: { opacity: 0.9 },
  hitIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  hitBody: { flex: 1, gap: 2 },
  hitTitle: { textAlign: 'left', fontSize: 15, fontWeight: '600', color: colors.primaryPressed },
  hitSnippet: { fontSize: 13, lineHeight: 18, color: colors.textSecondary, fontFamily: fontFamilyFor('400') },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 18, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg, paddingBottom: TAB_BAR_TOTAL_HEIGHT + spacing.lg },
  bigIcon: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  centerTitle: { fontSize: 22, textAlign: 'center', color: colors.primary },
  centerMessage: { textAlign: 'center' },
  primary: { alignSelf: 'stretch', minHeight: 52, borderRadius: radius.pill, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  primaryText: { color: colors.white },
  outline: { alignSelf: 'stretch', minHeight: 52, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  outlineText: { color: colors.primary },
});
