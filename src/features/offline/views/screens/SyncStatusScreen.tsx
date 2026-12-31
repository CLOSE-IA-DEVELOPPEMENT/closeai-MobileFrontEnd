import { useStrings } from '@/i18n';
import { routes } from '@/shared/navigation/routes';
import { AppText, Card, Screen, ScreenHeader } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { SyncSnapshot, SyncStepKey } from '../../models/offline.types';
import { overallProgress } from '../../services/syncEngine';
import { formatBytes } from '../../utils/format';
import { useSyncProgress } from '../../viewmodels/useOffline';
import { ProgressRing } from '../components/ProgressRing';

const STEPS: SyncStepKey[] = ['spaces', 'conversations', 'documents', 'references'];

// « Synchronisation » : progression en direct (anneau, étapes), pause, annulation.
export function SyncStatusScreen() {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { sync, pendingCount, pause, resume, cancel, retry } = useSyncProgress();

  const close = () => (router.canGoBack() ? router.back() : router.replace(routes.offlineSync));
  const active = sync.phase === 'running' || sync.phase === 'pausing' || sync.phase === 'paused';
  const percent = Math.round(overallProgress(sync) * 100);

  return (
    <Screen edges={['left', 'right']}>
      <ScreenHeader title={t.sync.title} onBack={close} backLabel={t.sync.back} compact />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.ringWrap}>
          <ProgressRing progress={sync.phase === 'idle' || sync.phase === 'blocked' ? 0 : percent / 100}>
            {sync.phase === 'done' ? (
              <Ionicons name="checkmark-circle" size={64} color={colors.success} />
            ) : (
              <>
                <AppText style={styles.percent}>{t.sync.percent(percent)}</AppText>
                {sync.bytesTotal > 0 && active ? (
                  <AppText variant="caption" style={styles.bytes}>
                    {t.sync.bytes(formatBytes(sync.bytesDone), formatBytes(sync.bytesTotal))}
                  </AppText>
                ) : null}
              </>
            )}
          </ProgressRing>
          <Headline sync={sync} />
        </View>

        {sync.phase !== 'idle' && sync.phase !== 'blocked' ? (
          <Card style={styles.card}>
            {STEPS.map((key, index) => (
              <StepRow key={key} step={key} sync={sync} last={index === STEPS.length - 1} />
            ))}
          </Card>
        ) : null}

        {sync.phase === 'blocked' ? (
          <View style={styles.message} accessibilityRole="alert">
            <Ionicons name="cloud-offline-outline" size={20} color={colors.info} />
            <AppText variant="caption" style={styles.messageText}>
              {t.offline.blocked[sync.blockedReason ?? 'offline']}
            </AppText>
          </View>
        ) : null}

        {sync.phase === 'error' && sync.errorKind ? (
          <View style={[styles.message, styles.messageError]} accessibilityRole="alert">
            <Ionicons name="alert-circle" size={20} color={colors.danger} />
            <AppText variant="caption" style={[styles.messageText, { color: colors.danger }]}>
              {t.sync.errors[sync.errorKind]}
            </AppText>
          </View>
        ) : null}

        {pendingCount > 0 ? (
          <Pressable onPress={() => router.push(routes.pendingQuestions)} accessibilityRole="button">
            <Card style={[styles.card, styles.pendingCard]}>
              <Ionicons name="time-outline" size={18} color={colors.accent} />
              <AppText style={styles.pendingText}>{t.sync.pendingRow(pendingCount)}</AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.iconInactive} />
            </Card>
          </Pressable>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {active ? (
          <>
            <Pressable
              onPress={sync.phase === 'paused' ? resume : pause}
              disabled={sync.phase === 'pausing'}
              accessibilityRole="button"
              style={({ pressed }) => [styles.outline, pressed && styles.pressed, sync.phase === 'pausing' && styles.disabled]}
            >
              <Ionicons name={sync.phase === 'paused' ? 'play' : 'pause'} size={16} color={colors.primaryText} />
              <AppText variant="button" style={styles.outlineText}>
                {sync.phase === 'paused' ? t.sync.resume : sync.phase === 'pausing' ? t.sync.pausing : t.sync.pause}
              </AppText>
            </Pressable>
            <Pressable onPress={cancel} accessibilityRole="button" style={styles.link}>
              <AppText variant="button" style={styles.linkText}>
                {t.sync.cancel}
              </AppText>
            </Pressable>
          </>
        ) : (
          <>
            {sync.phase === 'error' || sync.phase === 'cancelled' || sync.phase === 'blocked' ? (
              <Pressable
                onPress={() => retry(sync.phase === 'blocked' && sync.blockedReason === 'wifi_only')}
                disabled={sync.phase === 'blocked' && sync.blockedReason === 'offline'}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.primary,
                  pressed && styles.pressed,
                  sync.phase === 'blocked' && sync.blockedReason === 'offline' && styles.disabled,
                ]}
              >
                <AppText variant="button" style={styles.primaryText}>
                  {sync.phase === 'blocked' && sync.blockedReason === 'wifi_only' ? t.offline.cellularConfirm : t.sync.retry}
                </AppText>
              </Pressable>
            ) : null}
            <Pressable onPress={close} accessibilityRole="button" style={sync.phase === 'done' ? styles.primary : styles.link}>
              <AppText variant="button" style={sync.phase === 'done' ? styles.primaryText : styles.linkText}>
                {t.sync.close}
              </AppText>
            </Pressable>
          </>
        )}
      </View>
    </Screen>
  );
}

function Headline({ sync }: { sync: SyncSnapshot }) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const text =
    sync.phase === 'done'
      ? t.sync.doneTitle
      : sync.phase === 'cancelled'
        ? t.sync.cancelledTitle
        : sync.phase === 'error'
          ? t.sync.errorTitle
          : sync.phase === 'paused'
            ? t.sync.paused
            : sync.phase === 'idle'
              ? t.sync.idleTitle
              : null;
  if (!text) return null;
  return (
    <View style={styles.headline} accessibilityLiveRegion="polite">
      <AppText style={styles.headlineText}>{text}</AppText>
      {sync.phase === 'idle' ? (
        <AppText variant="caption" style={styles.headlineSub}>
          {t.sync.idleMessage}
        </AppText>
      ) : null}
    </View>
  );
}

function StepRow({ step, sync, last }: { step: SyncStepKey; sync: SyncSnapshot; last: boolean }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const state = sync.steps[step];
  const running = state.state === 'running';
  const done = state.state === 'done' || state.state === 'skipped';
  const failed = state.state === 'error';

  const right =
    state.state === 'done'
      ? t.sync.stepDone
      : state.state === 'skipped'
        ? t.sync.stepSkipped
        : state.state === 'error'
          ? t.sync.stepError
          : running && state.total > 0
            ? t.sync.count(state.done, state.total)
            : t.sync.stepPending;
  const rightColor = done ? colors.success : failed ? colors.danger : running ? colors.info : colors.textSecondary;

  return (
    <View style={[styles.stepRow, !last && styles.stepSeparator]}>
      <View style={[styles.stepIcon, done && styles.stepIconDone, running && styles.stepIconRunning, failed && styles.stepIconFailed]}>
        {done ? (
          <Ionicons name="checkmark" size={14} color={colors.success} />
        ) : running ? (
          <ActivityIndicator size="small" color={colors.accent} />
        ) : failed ? (
          <Ionicons name="close" size={14} color={colors.danger} />
        ) : (
          <View style={styles.hollow} />
        )}
      </View>
      <View style={styles.stepInfo}>
        <AppText style={styles.stepLabel}>{t.sync.steps[step]}</AppText>
        {step === 'documents' && running && sync.currentFile ? (
          <AppText variant="caption" numberOfLines={1} style={styles.stepFile}>
            {sync.currentFile}
          </AppText>
        ) : null}
      </View>
      <AppText variant="caption" style={[styles.stepRight, { color: rightColor }]}>
        {right}
      </AppText>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.lg },
  ringWrap: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  percent: { fontSize: 40, fontWeight: '700', color: colors.primaryText, lineHeight: 48 },
  bytes: { color: colors.textSecondary, fontWeight: '600' },
  headline: { alignItems: 'center', gap: 2 },
  headlineText: { fontSize: 18, fontWeight: '700', color: colors.primaryText },
  headlineSub: { color: colors.textSecondary, textAlign: 'center' },
  card: { padding: spacing.md, borderRadius: radius.md },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4, paddingVertical: 12 },
  stepSeparator: { borderBottomWidth: 1, borderBottomColor: colors.border },
  stepIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutralSurface,
  },
  stepIconDone: { backgroundColor: colors.successSurface },
  stepIconRunning: { backgroundColor: colors.peach },
  stepIconFailed: { backgroundColor: colors.dangerSurface },
  hollow: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.iconInactive },
  stepInfo: { flex: 1 },
  stepLabel: { textAlign: 'left', fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  stepFile: { textAlign: 'left', color: colors.textSecondary, fontSize: 11 },
  stepRight: { fontWeight: '700' },
  pendingCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pendingText: { flex: 1, textAlign: 'left', fontSize: 14, fontWeight: '500', color: colors.textPrimary },
  message: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md },
  messageError: { backgroundColor: colors.dangerSurface },
  messageText: { flex: 1, textAlign: 'left', color: colors.info },
  footer: { padding: spacing.md, gap: spacing.sm, alignItems: 'stretch' },
  outline: {
    minHeight: 50,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  outlineText: { color: colors.primaryText },
  primary: { minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.white },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: colors.link, fontWeight: '700' },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
});
