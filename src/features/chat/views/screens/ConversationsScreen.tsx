import { useDrawer } from '@/features/menu';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, BottomTabBar, RoundButton, Screen, ScreenHeader, TAB_BAR_TOTAL_HEIGHT } from '@/shared/ui';
import { radius, softShadow, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';
import type { Conversation } from '../../models/chat.types';
import { useConversationsViewModel } from '../../viewmodels/useConversationsViewModel';
import { useToast } from '../../viewmodels/useToast';
import { ConversationCard } from '../components/ConversationCard';
import { SwipeableRow } from '../components/SwipeableRow';
import { ConversationOptionsSheet } from '../components/ConversationOptionsSheet';
import { RenameDialog } from '../components/RenameDialog';
import { SpacePickerSheet } from '../components/SpacePickerSheet';
import { Toast } from '../components/Toast';

export function ConversationsScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { open: openMenu } = useDrawer();
  const vm = useConversationsViewModel();
  const toast = useToast();
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [sheet, setSheet] = useState<'options' | 'rename' | 'space' | null>(null);

  const close = () => {
    setSheet(null);
    setSelected(null);
  };

  const confirmDelete = (conversation: Conversation) => {
    close();
    Alert.alert(t.chat.deleteTitle, t.chat.deleteMessage, [
      { text: t.chat.sheet.cancel, style: 'cancel' },
      {
        text: t.chat.deleteConfirm,
        style: 'destructive',
        onPress: async () => {
          toast.show((await vm.remove(conversation.id)) ? t.chat.toasts.deleted : t.chat.toasts.actionFailed);
        },
      },
    ]);
  };

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader
        title={t.chat.listTitle}
        onMenu={openMenu}
        menuLabel={t.chat.menu}
        right={
          <RoundButton icon="bookmark-outline" label={t.chat.saved} onPress={() => router.push(routes.savedAnswers)} />
        }
      />

      <View style={styles.body}>
        {vm.isLoading ? (
          <View style={styles.center} accessibilityLabel={t.chat.loading}>
            <ActivityIndicator size="large" color={colors.primaryText} />
          </View>
        ) : vm.error && vm.items.length === 0 ? (
          <View style={styles.center} accessibilityRole="alert">
            <View style={styles.iconBox}>
              <Ionicons
                name={vm.error === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
                size={32}
                color={colors.status.danger.text}
              />
            </View>
            <AppText style={styles.message}>{t.chat.listErrors[vm.error]}</AppText>
            <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retry}>
              <AppText variant="button" style={styles.retryText}>
                {t.chat.retry}
              </AppText>
            </Pressable>
          </View>
        ) : (
          <SectionList
            sections={vm.sections}
            keyExtractor={(item) => item.id}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section }) => (
              <AppText variant="caption" accessibilityRole="header" style={styles.section}>
                {t.chat.sections[section.key]}
              </AppText>
            )}
            renderItem={({ item }) => (
              <SwipeableRow onDelete={() => confirmDelete(item)}>
                <ConversationCard
                  conversation={item}
                  onPress={() => router.push(routes.conversation(item.id))}
                  onLongPress={() => {
                    setSelected(item);
                    setSheet('options');
                  }}
                />
              </SwipeableRow>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListHeaderComponent={
              vm.error ? (
                <View style={styles.banner} accessibilityRole="alert">
                  <Ionicons name="alert-circle" size={18} color={colors.status.danger.text} />
                  <AppText variant="caption" style={styles.bannerText}>
                    {t.chat.listErrors[vm.error]}
                  </AppText>
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              <View style={styles.center}>
                <View style={styles.iconBox}>
                  <Ionicons name="chatbubbles-outline" size={32} color={colors.primaryText} />
                </View>
                <AppText variant="title" style={styles.emptyTitle}>
                  {t.chat.emptyTitle}
                </AppText>
                <AppText style={styles.message}>{t.chat.emptyMessage}</AppText>
              </View>
            }
            ListFooterComponent={
              vm.hasMore ? (
                <Pressable onPress={vm.loadMore} accessibilityRole="button" style={styles.more}>
                  {vm.isLoadingMore ? (
                    <ActivityIndicator color={colors.primaryText} />
                  ) : (
                    <AppText variant="link">{t.chat.loadMore}</AppText>
                  )}
                </Pressable>
              ) : undefined
            }
            onEndReached={vm.hasMore ? vm.loadMore : undefined}
            onEndReachedThreshold={0.4}
            contentContainerStyle={vm.items.length === 0 ? styles.emptyContent : styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={vm.isRefreshing}
                onRefresh={vm.refresh}
                colors={[colors.primaryText]}
                tintColor={colors.primaryText}
              />
            }
          />
        )}

        {!vm.isLoading ? (
          <Pressable
            onPress={() => router.push(routes.newConversation)}
            accessibilityRole="button"
            accessibilityLabel={t.chat.newConversation}
            style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
          >
            <Ionicons name="add" size={22} color={colors.onAccent} />
            <AppText variant="button" style={styles.fabText}>
              {t.chat.newConversation}
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <Toast message={toast.message ?? (vm.actionError ? t.chat.toasts.actionFailed : null)} bottom={TAB_BAR_TOTAL_HEIGHT + 84} />
      <BottomTabBar active="conversations" />

      <ConversationOptionsSheet
        title={selected?.title ?? null}
        visible={sheet === 'options'}
        onClose={close}
        onRename={() => setSheet('rename')}
        onChangeSpace={() => setSheet('space')}
        onDelete={() => selected && confirmDelete(selected)}
      />
      <RenameDialog
        visible={sheet === 'rename'}
        initialTitle={selected?.title ?? ''}
        onCancel={close}
        onConfirm={async (title) => {
          const target = selected;
          close();
          if (target) toast.show((await vm.patch(target.id, { title })) ? t.chat.toasts.renamed : t.chat.toasts.actionFailed);
        }}
      />
      <SpacePickerSheet
        visible={sheet === 'space'}
        currentSpaceId={selected?.spaceId ?? null}
        onClose={close}
        onPick={async (spaceId) => {
          const target = selected;
          close();
          if (target) toast.show((await vm.patch(target.id, { spaceId })) ? t.chat.toasts.spaceChanged : t.chat.toasts.actionFailed);
        }}
      />
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  body: { flex: 1 },
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 96 },
  emptyContent: { flexGrow: 1, paddingHorizontal: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { textAlign: 'center' },
  emptyTitle: { fontSize: 20, textAlign: 'center' },
  retry: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    justifyContent: 'center',
  },
  retryText: { color: colors.onAccent },
  section: { color: colors.textMuted, fontWeight: '600', marginTop: spacing.md, marginBottom: spacing.sm },
  separator: { height: spacing.sm },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.status.danger.background,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  bannerText: { flex: 1, color: colors.status.danger.text },
  more: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    ...softShadow,
  },
  fabPressed: { opacity: 0.9 },
  fabText: { color: colors.onAccent },
});
