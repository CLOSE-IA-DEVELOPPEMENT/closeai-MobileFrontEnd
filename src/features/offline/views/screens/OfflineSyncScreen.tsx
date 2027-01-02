import { useDrawer } from '@/features/menu';
import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Card, Screen, ScreenHeader } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { isOfflineStorageAvailable } from '../../db/database';
import { overallProgress } from '../../services/syncEngine';
import { setWifiOnly } from '../../services/settings';
import { formatBytes, formatWhen } from '../../utils/format';
import { useOfflineOverview } from '../../viewmodels/useOffline';
import { ConnectionPill } from '../components/ConnectionPill';
import { OfflineSpaceRow } from '../components/OfflineSpaceRow';

// « Hors ligne et synchronisation » : espace utilisé, espaces gardés sur le téléphone,
// règle Wi-Fi, questions en attente, synchronisation manuelle.
export function OfflineSyncScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { open: openMenu } = useDrawer();
  const vm = useOfflineOverview();
  const [available, setAvailable] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    void isOfflineStorageAvailable().then(setAvailable);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const say = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(text);
    timer.current = setTimeout(() => setNotice(null), 4000);
  }, []);

  const running = vm.sync.phase === 'running' || vm.sync.phase === 'pausing' || vm.sync.phase === 'paused';
  const usedRatio = vm.storage.limitBytes > 0 ? Math.min(1, vm.storage.usedBytes / vm.storage.limitBytes) : 0;

  const go = (allowCellular: boolean) => {
    void vm.syncNow(allowCellular);
    router.push(routes.syncStatus);
  };

  const onSync = () => {
    if (running) {
      router.push(routes.syncStatus);
      return;
    }
    if (vm.connection === 'offline') {
      say(t.offline.blocked.offline);
      return;
    }
    if (vm.wifiOnly && vm.networkKind === 'cellular') {
      Alert.alert(t.offline.cellularTitle, t.offline.cellularMessage, [
        { text: t.offline.cancel, style: 'cancel' },
        { text: t.offline.cellularConfirm, onPress: () => go(true) },
      ]);
      return;
    }
    go(false);
  };

  const onFree = () =>
    Alert.alert(t.offline.freeTitle, t.offline.freeMessage, [
      { text: t.offline.cancel, style: 'cancel' },
      {
        text: t.offline.freeConfirm,
        style: 'destructive',
        onPress: async () => {
          await vm.free();
          say(t.offline.freed);
        },
      },
    ]);

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader title={t.offline.title} onMenu={openMenu} menuLabel={t.offline.menu} compact />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!available ? (
          <View style={styles.warning} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={20} color={colors.danger} />
            <AppText variant="caption" style={styles.warningText}>
              {t.offline.unavailable}
            </AppText>
          </View>
        ) : null}

        <Card style={styles.card}>
          <View style={styles.storageHead}>
            <AppText style={styles.cardTitle}>{t.offline.storageUsed}</AppText>
            <ConnectionPill status={vm.connection} />
          </View>
          <AppText style={styles.storageValue}>
            {formatBytes(vm.storage.usedBytes)}{' '}
            <AppText style={styles.storageLimit}>{t.offline.storageOf(formatBytes(vm.storage.limitBytes))}</AppText>
          </AppText>
          <View style={styles.track} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(usedRatio * 100) }}>
            <View style={[styles.fill, { width: `${Math.max(usedRatio * 100, usedRatio > 0 ? 3 : 0)}%` }]} />
          </View>
          <AppText variant="caption" style={styles.lastSync}>
            {vm.lastSyncAt ? t.offline.lastSync(formatWhen(vm.lastSyncAt)) : t.offline.neverSynced}
          </AppText>
        </Card>

        <AppText variant="caption" style={styles.sectionLabel}>
          {t.offline.spacesSection.toUpperCase()}
        </AppText>
        <Card style={styles.card}>
          {vm.spaces.length === 0 ? (
            <AppText variant="caption" style={styles.empty}>
              {vm.loading ? t.spaces.subtitleLoading : t.offline.noSpaces}
            </AppText>
          ) : (
            vm.spaces.map((space, index) => (
              <OfflineSpaceRow
                key={space.id}
                space={space}
                last={index === vm.spaces.length - 1}
                onToggle={(offline) => void vm.toggleSpace(space.id, offline)}
              />
            ))
          )}
        </Card>

        <Card style={styles.card}>
          <View style={[styles.settingRow, styles.settingSeparator]}>
            <AppText style={styles.settingLabel}>{t.offline.wifiOnly}</AppText>
            <Switch
              value={vm.wifiOnly}
              onValueChange={(value) => void setWifiOnly(value)}
              trackColor={{ false: colors.peach, true: colors.primary }}
              thumbColor={colors.white}
              accessibilityLabel={t.offline.wifiOnly}
            />
          </View>
          <Pressable
            onPress={() => vm.pendingCount > 0 && router.push(routes.pendingQuestions)}
            disabled={vm.pendingCount === 0}
            accessibilityRole="button"
            style={styles.settingRow}
          >
            <Ionicons name="time-outline" size={18} color={colors.accent} />
            <AppText style={[styles.settingLabel, styles.pendingLabel]}>
              {vm.pendingCount > 0 ? t.offline.pendingRow(vm.pendingCount) : t.offline.pendingNone}
            </AppText>
            {vm.pendingCount > 0 ? <Ionicons name="chevron-forward" size={18} color={colors.iconInactive} /> : null}
          </Pressable>
        </Card>

        {notice ? (
          <View style={styles.notice} accessibilityLiveRegion="polite">
            <AppText variant="caption" style={styles.noticeText}>
              {notice}
            </AppText>
          </View>
        ) : null}

        <Pressable
          onPress={onSync}
          disabled={!available}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed, !available && styles.disabled]}
        >
          <Ionicons name="sync-outline" size={18} color={colors.white} />
          <AppText variant="button" style={styles.primaryText}>
            {running ? `${t.offline.syncing} ${Math.round(overallProgress(vm.sync) * 100)} %` : t.offline.syncNow}
          </AppText>
        </Pressable>

        <Pressable onPress={onFree} accessibilityRole="button" style={({ pressed }) => [styles.outline, pressed && styles.pressed]}>
          <Ionicons name="trash-outline" size={18} color={colors.primaryText} />
          <AppText variant="button" style={styles.outlineText}>
            {t.offline.free}
          </AppText>
        </Pressable>

        <View style={styles.info}>
          <Ionicons name="information-circle" size={18} color={colors.info} />
          <AppText variant="caption" style={styles.infoText}>
            {t.offline.info}
          </AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { padding: spacing.md, borderRadius: radius.md, gap: spacing.xs },
  storageHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { textAlign: 'left', fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  storageValue: { textAlign: 'left', fontSize: 30, fontWeight: '700', color: colors.primaryText, lineHeight: 40 },
  storageLimit: { fontSize: 15, fontWeight: '500', color: colors.textSecondary },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.peach, overflow: 'hidden', marginTop: 2 },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  lastSync: { textAlign: 'left', color: colors.textSecondary, marginTop: 4 },
  sectionLabel: { textAlign: 'left', color: colors.textSecondary, fontWeight: '700', letterSpacing: 0.8, marginTop: spacing.xs },
  empty: { textAlign: 'center', color: colors.textSecondary, paddingVertical: spacing.md },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 },
  settingSeparator: { borderBottomWidth: 1, borderBottomColor: colors.border },
  settingLabel: { flex: 1, textAlign: 'left', fontSize: 14, fontWeight: '500', color: colors.textPrimary },
  pendingLabel: { color: colors.textPrimary },
  primary: {
    minHeight: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryText: { color: colors.white },
  outline: {
    minHeight: 52,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  outlineText: { color: colors.primaryText },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
  info: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md },
  infoText: { flex: 1, textAlign: 'left', color: colors.info },
  notice: { backgroundColor: colors.neutralSurface, borderRadius: radius.sm, padding: spacing.sm + 4 },
  noticeText: { textAlign: 'center', color: colors.textSecondary, fontWeight: '600' },
  warning: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.dangerSurface, borderRadius: radius.sm, padding: spacing.sm + 4 },
  warningText: { flex: 1, textAlign: 'left', color: colors.danger },
});
