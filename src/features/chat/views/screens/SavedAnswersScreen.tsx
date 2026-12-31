import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import { radius, softShadow, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import type { Message } from '../../models/chat.types';
import { formatTime } from '../../utils/groupByDate';
import { toPlainText } from '../../utils/messageSegments';
import { useSavedViewModel } from '../../viewmodels/useSavedViewModel';
import { useToast } from '../../viewmodels/useToast';
import { Toast } from '../components/Toast';

export function SavedAnswersScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const vm = useSavedViewModel();
  const toast = useToast();

  const unsave = async (message: Message) => {
    toast.show((await vm.remove(message)) ? t.chat.toasts.unsaved : t.chat.toasts.actionFailed);
  };

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader title={t.chat.saved} compact onBack={() => router.back()} backLabel={t.chat.back} />
      <View style={styles.body}>
        {vm.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primaryText} />
          </View>
        ) : vm.error && vm.items.length === 0 ? (
          <View style={styles.center} accessibilityRole="alert">
            <AppText style={styles.message}>{t.chat.listErrors[vm.error]}</AppText>
            <Pressable onPress={vm.retry} accessibilityRole="button" style={styles.retry}>
              <AppText variant="button" style={styles.retryText}>
                {t.chat.retry}
              </AppText>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={vm.items}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Pressable
                  onPress={() => router.push(routes.conversation(item.conversationId))}
                  accessibilityRole="button"
                  accessibilityLabel={t.chat.savedOpen}
                  style={styles.cardMain}
                >
                  <AppText numberOfLines={5} style={styles.text}>
                    {toPlainText(item.content)}
                  </AppText>
                  <AppText variant="caption" style={styles.meta}>
                    {[formatTime(item.createdAt), item.references.length > 0 ? t.chat.savedSources(item.references.length) : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => void unsave(item)}
                  accessibilityRole="button"
                  accessibilityLabel={t.chat.savedRemove}
                  style={styles.bookmark}
                >
                  <Ionicons name="bookmark" size={22} color={colors.accent} />
                </Pressable>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              <View style={styles.center}>
                <View style={styles.iconBox}>
                  <Ionicons name="bookmark-outline" size={32} color={colors.primaryText} />
                </View>
                <AppText variant="title" style={styles.emptyTitle}>
                  {t.chat.savedEmptyTitle}
                </AppText>
                <AppText style={styles.message}>{t.chat.savedEmptyMessage}</AppText>
              </View>
            }
            ListFooterComponent={vm.isLoadingMore ? <ActivityIndicator color={colors.primaryText} /> : undefined}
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
      </View>
      <Toast message={toast.message} bottom={spacing.xl} />
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  body: { flex: 1 },
  list: { padding: spacing.md },
  emptyContent: { flexGrow: 1 },
  separator: { height: spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 20, textAlign: 'center' },
  message: { textAlign: 'center' },
  retry: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    justifyContent: 'center',
  },
  retryText: { color: colors.onAccent },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...softShadow,
  },
  cardMain: { flex: 1, padding: spacing.md, gap: spacing.xs },
  text: { textAlign: 'left', color: colors.textPrimary, fontSize: 14, lineHeight: 21 },
  meta: { color: colors.textMuted },
  bookmark: { width: 52, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
});
