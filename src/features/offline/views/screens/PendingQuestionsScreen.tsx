import { BottomSheet, SheetRow } from '@/features/chat/views/components/BottomSheet';
import { Toast } from '@/features/chat/views/components/Toast';
import { useToast } from '@/features/chat/viewmodels/useToast';
import { fr } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Card, Screen, ScreenHeader } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PendingQuestion } from '../../models/offline.types';
import { formatWhen } from '../../utils/format';
import { usePendingQuestions } from '../../viewmodels/useOffline';
import { EditQuestionDialog } from '../components/EditQuestionDialog';

// « Questions en attente » : les questions posées sans connexion, avant leur envoi.
export function PendingQuestionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast(2600);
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
      if (result.sent > 0) toast.show(fr.pending.sentToast(result.sent));
      else if (result.failed > 0) toast.show(fr.pending.failedToast);
      else if (result.offline) toast.show(fr.pending.stillWaiting);
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = (question: PendingQuestion) => {
    setMenuFor(null);
    Alert.alert(fr.pending.removeTitle, fr.pending.removeMessage, [
      { text: fr.pending.cancel, style: 'cancel' },
      { text: fr.pending.remove, style: 'destructive', onPress: () => void remove(question.id) },
    ]);
  };

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader
        title={fr.pending.title}
        subtitle={items.length === 0 ? fr.pending.subtitleEmpty : fr.pending.subtitle(items.length, sending)}
        onBack={back}
        backLabel={fr.sync.back}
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
                  {fr.pending.offlineBanner}
                </AppText>
              </View>
            ) : sending ? (
              <View style={[styles.banner, styles.bannerOnline]} accessibilityLiveRegion="polite">
                <Ionicons name="wifi" size={18} color={colors.success} />
                <AppText variant="caption" style={[styles.bannerText, { color: colors.success }]}>
                  {fr.pending.onlineBanner}
                </AppText>
              </View>
            ) : null
          ) : null
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="time-outline" size={32} color={colors.primary} />
              </View>
              <AppText variant="title" style={styles.emptyTitle}>
                {fr.pending.emptyTitle}
              </AppText>
              <AppText>{fr.pending.emptyMessage}</AppText>
            </View>
          )
        }
        ListFooterComponent={items.length > 0 ? <AppText variant="caption" style={styles.footerNote}>{fr.pending.footerNote}</AppText> : null}
        renderItem={({ item }) => {
          const spaceName = item.spaceName ?? (item.spaceId ? spaceNames[item.spaceId] : null) ?? fr.pending.allSpaces;
          return (
            <Pressable
              onPress={() => router.push(routes.conversation(item.conversationId))}
              accessibilityRole="button"
              accessibilityLabel={item.question}
            >
              <Card style={styles.card}>
                <View style={styles.cardTop}>
                  <Ionicons name="time-outline" size={20} color={colors.accent} style={styles.clock} />
                  <AppText style={styles.question} numberOfLines={3}>
                    {item.question}
                  </AppText>
                  <Pressable
                    onPress={() => setMenuFor(item)}
                    disabled={item.status === 'sending'}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={fr.pending.options}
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
                    {fr.pending.asked(formatWhen(item.createdAt))}
                  </AppText>
                </View>
                <StatusChip status={item.status} />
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
                {fr.pending.sendNow}
              </AppText>
            </>
          )}
        </Pressable>
        {offline && items.length > 0 ? (
          <AppText variant="caption" style={styles.sendNowNote}>
            {fr.pending.sendNowOffline}
          </AppText>
        ) : null}
      </View>

      <BottomSheet visible={menuFor !== null} title={menuFor?.question} onClose={() => setMenuFor(null)}>
        <SheetRow
          label={fr.pending.edit}
          icon={<Ionicons name="pencil" size={20} color={colors.primary} />}
          onPress={() => {
            setEditing(menuFor);
            setMenuFor(null);
          }}
        />
        <SheetRow
          label={fr.pending.remove}
          danger
          icon={<Ionicons name="trash-outline" size={20} color={colors.danger} />}
          onPress={() => menuFor && confirmRemove(menuFor)}
        />
        <SheetRow label={fr.pending.cancel} onPress={() => setMenuFor(null)} />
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
        {fr.pending.status[status]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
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
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 20, textAlign: 'center' },
  bottom: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs, backgroundColor: colors.background },
  sendNow: { minHeight: 52, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  sendNowOn: { backgroundColor: colors.primary },
  sendNowOff: { backgroundColor: colors.neutralSurface },
  sendNowNote: { textAlign: 'center', color: colors.textSecondary },
  pressed: { opacity: 0.85 },
});
