import { useStrings } from '@/i18n';
import { Ionicons } from '@expo/vector-icons';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useColors, useThemedStyles, type ThemeColors } from '@/themes';
import Constants from 'expo-constants';
import { useState } from 'react';
import { AppText } from './AppText';
import { IconStack, StatusIcon, StatusScreen, type StatusAction } from './StatusScreen';

// ---------- Maintenance ----------
export function MaintenanceScreen({ onRetry, onOffline, notice }: { onRetry: () => void; onOffline: () => void; notice?: string | null }) {
  const t = useStrings();
  const colors = useColors();
  return (
    <StatusScreen
      variant="app"
      visual={
        <StatusIcon tone="peach" shape="circle" size={112}>
          <IconStack base="cloud-outline" overlay="construct" size={64} color={colors.primaryText} overlayColor={colors.accent} overlayScale={0.46} />
        </StatusIcon>
      }
      badge={{ icon: 'build-outline', label: t.appState.maintenance.badge }}
      title={t.appState.maintenance.title}
      message={notice ?? t.appState.maintenance.message}
      actions={[
        { label: t.appState.maintenance.retry, onPress: onRetry },
        { label: t.appState.maintenance.offline, variant: 'outline', onPress: onOffline },
      ]}
      footnote={t.appState.maintenance.note}
    />
  );
}

// ---------- Erreur inattendue ----------
export function ErrorScreen({
  code,
  onRetry,
  onBack,
  onCopy,
}: {
  code: string;
  onRetry: () => void;
  onBack: () => void;
  onCopy: (code: string) => Promise<boolean>;
}) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await onCopy(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <StatusScreen
      variant="app"
      visual={
        <StatusIcon tone="danger" size={72}>
          <Ionicons name="alert-circle" size={38} color={colors.dangerFill} />
        </StatusIcon>
      }
      title={t.appState.error.title}
      message={t.appState.error.message}
      extra={
        <View style={styles.codeChip}>
          <AppText variant="caption" style={styles.codeText}>
            {t.appState.error.code(code)}
          </AppText>
          <Pressable onPress={copy} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.appState.error.copy} style={styles.copy}>
            <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color={colors.link} />
            <AppText variant="link" style={styles.copyText}>
              {copied ? t.appState.error.copied : t.appState.error.copy}
            </AppText>
          </Pressable>
        </View>
      }
      actions={[
        { label: t.appState.error.retry, onPress: onRetry },
        { label: t.appState.error.back, variant: 'outline', onPress: onBack },
      ]}
    />
  );
}

// Code court et stable pour un message d'erreur donné (sert au support : « ERR-5021 »).
export function errorCodeFor(error: unknown): string {
  const text = error instanceof Error ? `${error.name}:${error.message}` : String(error);
  let hash = 7;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 9000;
  return `ERR-${1000 + hash}`;
}

// ---------- Mise à jour obligatoire ----------
export function UpdateRequiredScreen({ installed, required }: { installed: string; required: string }) {
  const t = useStrings();
  const colors = useColors();
  const open = () => {
    const pkg = Constants.expoConfig?.android?.package ?? '';
    const market = `market://details?id=${pkg}`;
    const web = `https://play.google.com/store/apps/details?id=${pkg}`;
    Linking.openURL(Platform.OS === 'android' ? market : web).catch(() => Linking.openURL(web).catch(() => {}));
  };
  return (
    <StatusScreen
      variant="app"
      visual={
        <StatusIcon tone="peach" size={64}>
          <Ionicons name="arrow-down-circle-outline" size={38} color={colors.primaryText} />
        </StatusIcon>
      }
      title={t.appState.update.title}
      message={`${t.appState.update.message}\n\n${t.appState.update.versions(installed, required)}`}
      actions={[{ label: t.appState.update.action, onPress: open }]}
    />
  );
}

// ---------- Contenu introuvable / accès non autorisé ----------
export function ContentStateScreen({ kind, onBack }: { kind: 'notFound' | 'forbidden'; onBack: () => void }) {
  const t = useStrings();
  const colors = useColors();
  const copy = kind === 'notFound' ? t.appState.notFound : t.appState.forbidden;
  const action: StatusAction = { label: copy.back, onPress: onBack };
  return (
    <StatusScreen
      variant="app"
      visual={
        kind === 'notFound' ? (
          <StatusIcon tone="neutral" size={64}>
            <IconStack base="document-text-outline" overlay="help" size={36} color={colors.textSecondary} overlayScale={0.4} />
          </StatusIcon>
        ) : (
          <StatusIcon tone="danger" size={64}>
            <Ionicons name="lock-closed" size={32} color={colors.dangerFill} />
          </StatusIcon>
        )
      }
      title={copy.title}
      message={copy.message}
      actions={[action]}
    />
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    codeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    codeText: { color: colors.textPrimary, fontWeight: '600', fontSize: 12 },
    copy: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    copyText: { fontSize: 12 },
  });
