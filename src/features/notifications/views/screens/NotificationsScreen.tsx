import { useDrawer } from '@/features/menu';
import { useStrings } from '@/i18n';
import { useDialog } from '@/shared/dialogs/DialogProvider';
import { AppText, Screen, ScreenHeader } from '@/shared/ui';
import { formatShort } from '@/shared/utils/dates';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import type { AppNotification, NotificationKind } from '../../models/notification.types';
import { useNotifications } from '../../viewmodels/NotificationsProvider';

const ICONS: Record<NotificationKind, keyof typeof Ionicons.glyphMap> = {
  info: 'information-circle',
  success: 'checkmark-circle',
  warning: 'warning',
  danger: 'alert-circle',
};

// « Notifications » : document prêt, compte, alertes. Un appui marque comme lu.
export function NotificationsScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { open: openMenu } = useDrawer();
  const { confirm } = useDialog();
  const n = useNotifications();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await n.refresh();
    setRefreshing(false);
  }, [n]);

  const clearAll = async () => {
    const accepted = await confirm({
      icon: 'trash-outline',
      danger: true,
      title: t.notificationCenter.clearTitle,
      message: t.notificationCenter.clearMessage,
      confirmLabel: t.notificationCenter.clearConfirm,
      cancelLabel: t.notificationCenter.cancel,
    });
    if (accepted) n.clear();
  };

  const tone = (kind: NotificationKind) =>
    kind === 'success' ? colors.status.success : kind === 'danger' ? colors.status.danger : kind === 'warning' ? colors.status.progress : colors.status.neutral;

  const renderItem = ({ item }: { item: AppNotification }) => {
    const palette = tone(item.kind);
    return (
      <Pressable
        onPress={() => !item.read && n.markRead(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`${item.read ? '' : t.notificationCenter.unread + '. '}${item.title}. ${item.message}`}
        style={({ pressed }) => [styles.card, !item.read && styles.cardUnread, pressed && styles.pressed]}
      >
        <View style={[styles.icon, { backgroundColor: palette.background }]}>
          <Ionicons name={ICONS[item.kind]} size={22} color={palette.text} />
        </View>
        <View style={styles.texts}>
          <View style={styles.titleRow}>
            <AppText style={[styles.title, !item.read && styles.titleUnread]} numberOfLines={2}>
              {item.title}
            </AppText>
            {!item.read ? <View style={styles.dot} /> : null}
          </View>
          <AppText variant="caption" style={styles.message}>
            {item.message}
          </AppText>
          <AppText variant="caption" style={styles.time}>
            {formatShort(item.createdAt)}
          </AppText>
        </View>
      </Pressable>
    );
  };

  const empty = () => {
    if (n.status === 'loading') {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryText} />
        </View>
      );
    }
    if (n.status === 'error') {
      return (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.textSecondary} />
          <AppText style={styles.emptyMessage}>{n.offline ? t.notificationCenter.offline : t.notificationCenter.loadError}</AppText>
          <Pressable onPress={() => void refresh()} accessibilityRole="button" style={styles.button}>
            <AppText variant="button" style={styles.buttonText}>
              {t.notificationCenter.retry}
            </AppText>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={styles.center}>
        <View style={styles.emptyIcon}>
          <Ionicons name="notifications-outline" size={32} color={colors.primaryText} />
        </View>
        <AppText variant="title" style={styles.emptyTitle}>
          {t.notificationCenter.emptyTitle}
        </AppText>
        <AppText style={styles.emptyMessage}>{t.notificationCenter.emptyMessage}</AppText>
      </View>
    );
  };

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader
        title={t.notificationCenter.title}
        subtitle={n.unreadCount > 0 ? t.notificationCenter.subtitleUnread(n.unreadCount) : t.notificationCenter.subtitleNone}
        onMenu={openMenu}
        menuLabel={t.notificationCenter.menu}
      />
      {n.items.length > 0 ? (
        <View style={styles.actions}>
          <Pressable onPress={n.markAllRead} disabled={n.unreadCount === 0} accessibilityRole="button" style={[styles.action, n.unreadCount === 0 && styles.disabled]}>
            <Ionicons name="checkmark-done-outline" size={18} color={colors.primaryText} />
            <AppText variant="caption" style={styles.actionText}>
              {t.notificationCenter.markAll}
            </AppText>
          </Pressable>
          <Pressable onPress={() => void clearAll()} accessibilityRole="button" style={styles.action}>
            <Ionicons name="trash-outline" size={18} color={colors.dangerFill} />
            <AppText variant="caption" style={[styles.actionText, { color: colors.dangerFill }]}>
              {t.notificationCenter.clear}
            </AppText>
          </Pressable>
        </View>
      ) : null}
      <FlatList
        data={n.items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        contentContainerStyle={n.items.length === 0 ? styles.emptyList : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primaryText} colors={[colors.primaryText]} />}
      />
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    list: { padding: spacing.md, paddingBottom: spacing.xl },
    emptyList: { flexGrow: 1 },
    gap: { height: spacing.sm },
    actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingTop: spacing.sm },
    action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 },
    actionText: { color: colors.primaryText, fontWeight: '700' },
    disabled: { opacity: 0.4 },
    card: { flexDirection: 'row', gap: spacing.sm + 4, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    cardUnread: { borderColor: colors.primaryText, backgroundColor: colors.peach },
    pressed: { opacity: 0.85 },
    icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    texts: { flex: 1, gap: 2 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { flex: 1, textAlign: 'left', color: colors.textPrimary, fontSize: 14 },
    titleUnread: { fontWeight: '700' },
    dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent },
    message: { textAlign: 'left', color: colors.textPrimary, fontSize: 13 },
    time: { textAlign: 'left', color: colors.textSecondary, fontSize: 11, marginTop: 2 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm, minHeight: 320 },
    emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
    emptyTitle: { textAlign: 'center', color: colors.textPrimary },
    emptyMessage: { textAlign: 'center', color: colors.textSecondary },
    button: { marginTop: spacing.sm, minHeight: 44, paddingHorizontal: 24, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
    buttonText: { color: colors.onPrimary },
  });
