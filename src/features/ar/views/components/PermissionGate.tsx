import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

type Props = {
  kind: 'ask' | 'denied' | 'unavailable';
  onAllow?: () => void;
};

// Explique pourquoi la caméra est nécessaire, avant de demander l'autorisation.
export function PermissionGate({ kind, onAllow }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const unavailable = kind === 'unavailable';
  return (
    <View style={styles.wrap}>
      <View style={styles.icon}>
        <Ionicons name={unavailable ? 'cloud-download-outline' : 'camera-outline'} size={36} color={colors.primaryText} />
      </View>
      <AppText variant="title" style={styles.title}>
        {unavailable ? t.ar.permission.unavailableTitle : t.ar.permission.title}
      </AppText>
      <AppText style={styles.message}>
        {unavailable ? t.ar.permission.unavailableMessage : kind === 'denied' ? t.ar.permission.deniedMessage : t.ar.permission.message}
      </AppText>
      {!unavailable ? (
        <Pressable
          onPress={kind === 'denied' ? () => void Linking.openSettings() : onAllow}
          accessibilityRole="button"
          style={styles.button}
        >
          <AppText variant="button" style={styles.buttonText}>
            {kind === 'denied' ? t.ar.permission.openSettings : t.ar.permission.allow}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md, backgroundColor: colors.background },
    icon: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
    title: { textAlign: 'center', color: colors.textPrimary },
    message: { textAlign: 'center', color: colors.textSecondary },
    button: { minHeight: 50, paddingHorizontal: 28, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
    buttonText: { color: colors.onPrimary },
  });
