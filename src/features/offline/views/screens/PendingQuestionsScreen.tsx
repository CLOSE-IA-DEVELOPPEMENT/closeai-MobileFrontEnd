import { BottomSheet, SheetRow } from '@/features/chat/views/components/BottomSheet';
import { Toast } from '@/features/chat/views/components/Toast';
import { useToast } from '@/features/chat/viewmodels/useToast';
import { useStrings } from '@/i18n';
import { useDialog } from '@/shared/dialogs/DialogProvider';
import { routes } from '@/shared/navigation/routes';
import { AppText, Card, Screen, ScreenHeader } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PendingQuestion } from '../../models/offline.types';
import { formatWhen } from '../../utils/format';
import { usePendingQuestions } from '../../viewmodels/useOffline';
import { EditQuestionDialog } from '../components/EditQuestionDialog';

// « Questions en attente » : les questions posées sans connexion, avant leur envoi.
export function PendingQuestionsScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast(2600);
  const { confirm } = useDialog();
  const { items, spaceNames, loading, connection, sending, edit, remove, sendNow } = usePendingQuestions();
  const [menuFor, setMenuFor] = useState<PendingQuestion | null>(null);
  const [editing, setEditing] = useState<PendingQuestion | null>(null);
  const [busy, setBusy] = useState(false);

  const offline = connection === 'offline';
  const back = () => (router.canGoBack() ? router.back() : router.replace(routes.offlineSync));

  const onSendNow = async () => {
    if (offline || busy) return;
    setBusy(true);
    try {
      const result = await sendNow();
      if (result.sent > 0) toast.show(t.pending.sentToast(result.sent));
      else if (result.failed > 0) toast.show(t.pending.failedToast);
      else if (result.offline) toast.show(t.pending.stillWaiting);
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = async (question: PendingQuestion) => {
    setMenuFor(null);
    const accepted = await confirm({
      icon: 'trash-outline',
      danger: true,
      title: t.pending.removeTitle,
      message: t.pending.removeMessage,
      confirmLabel: t.pending.remove,
      cancelLabel: t.pending.cancel,
    });
    if (accepted) void remove(question.id);
  };

  const failedCount = items.filter((item) => item.status === 'failed').length;
  const retryOne = async () => {
    if (offline || busy) return;
    await onSendNow();
  };

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader
        title={t.pending.title}
        subtitle={
          items.length === 0
            ? t.pending.subtitleEmpty
            : failedCount > 0 && !sending
              ? t.pending.subtitleFailed(items.length)
              : t.pending.subtitle(items.length, sending)
        }
        onBack={back}
        backLabel={t.sync.back}
        compact
      />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          items.length > 0 ? (
            offline ? (
              <View style={styles.banner} accessibilityRole="alert">
                <Ionicons name="cloud-offline-outline" size={18} color={colors.textSecondary} />
                <AppText variant="caption" style={styles.bannerText}>
                  {t.pending.offlineBanner}
                </AppText>
              </View>
            ) : sending ? (
              <View style={[styles.banner, styles.bannerOnline]} accessibilityLiveRegion="polite">
                <Ionicons name="wifi" size={18} color={colors.success} />
                <AppText variant="caption" style={[styles.bannerText, { color: colors.success }]}>
                  {t.pending.onlineBanner}
                </AppText>
              </View>
            ) : undefined
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primaryText} style={styles.loader} />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="checkmark" size={34} color={colors.success} />
              </View>
              <AppText variant="title" style={styles.emptyTitle}>
                {t.pending.emptyTitle}
              </AppText>
              <AppText>{t.pending.emptyMessage}</AppText>
            </View>
          )
        }
        ListFooterComponent={items.length > 0 ? <AppText variant="caption" style={styles.footerNote}>{t.pending.footerNote}</AppText> : undefined}
        renderItem={({ item }) => {
          const spaceName = item.spaceName ?? (item.spaceId ? spaceNames[item.spaceId] : null) ?? t.pending.allSpaces;
          return (
            <Pressable
              onPress={() => router.push(routes.conversation(item.conversationId))}
              accessibilityRole="button"
              accessibilityLabel={item.question}
            >
              <Card style={styles.card}>
                <View style={styles.cardTop}>
                  <Ionicons
                    name={item.status === 'failed' ? 'alert-circle' : 'time-outline'}
                    size={20}
                    color={item.status === 'failed' ? colors.danger : colors.accent}
                    style={styles.clock}
                  />
                  <AppText style={styles.question} numberOfLines={3}>
                    {item.question}
                  </AppText>
                  <Pressable
                    onPress={() => setMenuFor(item)}
                    disabled={item.status === 'sending'}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t.pending.options}
                    style={styles.more}
                  >
                    <Ionicons name="ellipsis-vertical" size={18} color={colors.textSecondary} />
                  </Pressable>
                </View>
                <View style={styles.chips}>
                  <View style={styles.spaceChip}>
                    <AppText variant="caption" numberOfLines={1} style={styles.spaceChipText}>
                      {spaceName}
                    </AppText>
                  </View>
                  <AppText variant="caption" style={styles.when}>
                    {t.pending.asked(formatWhen(item.createdAt))}
                  </AppText>
                </View>
                <StatusChip status={item.status} />
                {item.status === 'failed' ? (
                  <Pressable
                    onPress={() => void retryOne()}
                    disabled={offline || busy}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.retryOne, (offline || busy) && styles.retryOff, pressed && styles.pressed]}
                  >
                    <Ionicons name="refresh" size={16} color={colors.danger} />
                    <AppText variant="button" style={styles.retryOneText}>
                      {t.pending.retry}
                    </AppText>
                  </Pressable>
                ) : null}
              </Card>
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable
          onPress={onSendNow}
          disabled={offline || busy || items.length === 0}
          accessibilityRole="button"
          accessibilityState={{ disabled: offline || busy || items.length === 0 }}
          style={({ pressed }) => [styles.sendNow, offline || items.length === 0 ? styles.sendNowOff : styles.sendNowOn, pressed && styles.pressed]}
        >
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name="sync-outline" size={18} color={offline || items.length === 0 ? colors.textSecondary : colors.white} />
              <AppText variant="button" style={{ color: offline || items.length === 0 ? colors.textSecondary : colors.white }}>
                {t.pending.sendNow}
              </AppText>
            </>
          )}
        </Pressable>
        {offline && items.length > 0 ? (
          <AppText variant="caption" style={styles.sendNowNote}>
            {t.pending.sendNowOffline}
          </AppText>
        ) : null}
      </View>

      <BottomSheet visible={menuFor !== null} title={menuFor?.question} onClose={() => setMenuFor(null)}>
        <SheetRow
          label={t.pending.edit}
          icon={<Ionicons name="pencil" size={20} color={colors.primaryText} />}
          onPress={() => {
            setEditing(menuFor);
            setMenuFor(null);
          }}
        />
        <SheetRow
          label={t.pending.remove}
          danger
          icon={<Ionicons name="trash-outline" size={20} color={colors.danger} />}
          onPress={() => menuFor && void confirmRemove(menuFor)}
        />
        <SheetRow label={t.pending.cancel} onPress={() => setMenuFor(null)} />
      </BottomSheet>

      <EditQuestionDialog
        visible={editing !== null}
        initialText={editing?.question ?? ''}
        onCancel={() => setEditing(null)}
        onConfirm={async (text) => {
          const target = editing;
          setEditing(null);
          if (target) await edit(target.id, text);
        }}
      />

      <Toast message={toast.message} bottom={insets.bottom + 110} />
    </Screen>
  );
}

function StatusChip({ status }: { status: PendingQuestion['status'] }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const sending = status === 'sending';
  const failed = status === 'failed';
  return (
    <View style={[styles.statusChip, failed && styles.statusFailed]}>
      {sending ? (
        <ActivityIndicator size="small" color={colors.accent} style={styles.spinner} />
      ) : (
        <View style={[styles.dot, failed && { backgroundColor: colors.danger }]} />
      )}
      <AppText variant="caption" style={[styles.statusText, failed && { color: colors.danger }]}>
        {t.pending.status[status]}
      </AppText>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  list: { padding: spacing.md, paddingBottom: spacing.xl, flexGrow: 1 },
  separator: { height: spacing.sm + 4 },
  loader: { marginTop: spacing.xl },
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.neutralSurface, borderRadius: radius.md, padding: spacing.sm + 4, marginBottom: spacing.md },
  bannerOnline: { backgroundColor: colors.successSurface },
  bannerText: { flex: 1, textAlign: 'left', color: colors.textSecondary, fontWeight: '600' },
  card: { padding: spacing.md, borderRadius: radius.md, gap: spacing.sm },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  clock: { marginTop: 2 },
  question: { flex: 1, textAlign: 'left', fontSize: 15, fontWeight: '700', color: colors.textPrimary, lineHeight: 21 },
  more: { padding: 4 },
  chips: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  spaceChip: { maxWidth: '60%', backgroundColor: colors.peach, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  spaceChipText: { color: colors.info, fontWeight: '600', fontSize: 12 },
  when: { color: colors.textSecondary, fontSize: 12 },
  statusChip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, backgroundColor: colors.neutralSurface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  statusFailed: { backgroundColor: colors.dangerSurface },
  statusText: { color: colors.textSecondary, fontWeight: '600', fontSize: 12 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.iconInactive },
  spinner: { transform: [{ scale: 0.6 }], width: 14, height: 14 },
  footerNote: { textAlign: 'left', color: colors.textSecondary, marginTop: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.successSurface, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 20, textAlign: 'center' },
  bottom: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs, backgroundColor: colors.background },
  sendNow: { minHeight: 52, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  sendNowOn: { backgroundColor: colors.primary },
  sendNowOff: { backgroundColor: colors.neutralSurface },
  sendNowNote: { textAlign: 'center', color: colors.textSecondary },
  pressed: { opacity: 0.85 },
  retryOne: { minHeight: 44, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.danger, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 2 },
  retryOff: { opacity: 0.5 },
  retryOneText: { color: colors.danger },
});
