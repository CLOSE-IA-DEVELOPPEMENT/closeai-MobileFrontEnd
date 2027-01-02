import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import { radius, softShadow, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import type { ReportedAnswer } from '../../models/chat.types';
import { formatTime } from '../../utils/groupByDate';
import { toPlainText } from '../../utils/messageSegments';
import { useReportsViewModel } from '../../viewmodels/useReportsViewModel';
import { useToast } from '../../viewmodels/useToast';
import { ReportStatus } from '../components/ReportStatus';
import { Toast } from '../components/Toast';

export function MyReportsScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const vm = useReportsViewModel();
  const toast = useToast();

  const confirmRemove = (item: ReportedAnswer) =>
    Alert.alert(t.reports.removeTitle, t.reports.removeMessage, [
      { text: t.report.cancel, style: 'cancel' },
      {
        text: t.reports.removeConfirm,
        style: 'destructive',
        onPress: async () => {
          toast.show((await vm.remove(item)) ? t.reports.removed : t.chat.toasts.actionFailed);
        },
      },
    ]);

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <ScreenHeader title={t.reports.title} compact onBack={() => router.back()} backLabel={t.chat.back} />
      <View style={styles.body}>
        {vm.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primaryText} />
          </View>
        ) : vm.error && vm.items.length === 0 ? (
          <View style={styles.center} accessibilityRole="alert">
            <AppText style={styles.message}>{t.reports.loadError}</AppText>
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
              <ReportCard
                item={item}
                onPress={() => router.push(routes.conversation(item.conversationId))}
                onRemove={() => confirmRemove(item)}
              />
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              <View style={styles.center}>
                <View style={styles.iconBox}>
                  <Ionicons name="flag-outline" size={32} color={colors.primaryText} />
                </View>
                <AppText variant="title" style={styles.emptyTitle}>
                  {t.reports.emptyTitle}
                </AppText>
                <AppText style={styles.message}>{t.reports.emptyMessage}</AppText>
              </View>
            }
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

function ReportCard({ item, onPress, onRemove }: { item: ReportedAnswer; onPress: () => void; onRemove: () => void }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { report } = item;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={t.chat.savedOpen}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cardHeader}>
        <AppText numberOfLines={3} style={styles.question}>
          {item.question ?? item.conversationTitle ?? t.reports.title}
        </AppText>
        {report.status === 'handled' ? (
          <Pressable
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel={t.reports.remove}
            style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
          >
            <Ionicons name="trash-outline" size={20} color={colors.status.danger.text} />
          </Pressable>
        ) : null}
      </View>
      <AppText numberOfLines={3} style={styles.answer}>
        {toPlainText(item.content)}
      </AppText>
      <AppText variant="caption" style={styles.meta}>
        {[report.reason ? t.report.reasons[report.reason] : null, formatTime(report.reportedAt)].filter(Boolean).join(' · ')}
      </AppText>
      <ReportStatus report={report} />
    </Pressable>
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
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    ...softShadow,
  },
  pressed: { opacity: 0.85 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  remove: { width: 48, height: 48, marginTop: -12, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  question: { flex: 1, textAlign: 'left', color: colors.textPrimary, fontSize: 15, fontWeight: '700', lineHeight: 22 },
  answer: { textAlign: 'left', color: colors.textSecondary, fontSize: 14, lineHeight: 21 },
  meta: { color: colors.textMuted },
});
