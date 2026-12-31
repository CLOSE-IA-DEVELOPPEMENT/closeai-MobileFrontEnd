import { useStrings } from '@/i18n';
import { IconStack, SpinnerLogo, StatusIcon, StatusScreen } from '@/shared/ui';
import { useColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/ui';
import type { AuthErrorKind } from '../../models/auth.errors';

// Erreurs de connexion qui ont leur propre écran plein cadre (les autres restent sous le bouton Google).
export const FULL_SCREEN_ERRORS: AuthErrorKind[] = [
  'account_not_found',
  'account_suspended',
  'domain_not_allowed',
  'school_inactive',
  'network',
  'server_error',
];

export function VerifyingScreen() {
  const t = useStrings();
  return (
    <StatusScreen
      variant="auth"
      visual={<SpinnerLogo />}
      title={t.authState.verifying.title}
      message={t.authState.verifying.message}
    />
  );
}

type Props = {
  kind: AuthErrorKind;
  email: string | null;
  onRetry: () => void;
  onOtherAccount: () => void;
};

// Les écrans « compte non activé », « suspendu », « adresse non autorisée », « établissement désactivé »
// et « la connexion a échoué ».
export function AuthStateScreen({ kind, email, onRetry, onOtherAccount }: Props) {
  const t = useStrings();
  const colors = useColors();

  switch (kind) {
    case 'account_not_found':
      return (
        <StatusScreen
          variant="auth"
          visual={
            <StatusIcon tone="peach" shape="circle" size={104}>
              <IconStack base="shield-outline" overlay="lock-closed" size={58} color={colors.primaryText} overlayColor={colors.accent} overlayScale={0.42} />
            </StatusIcon>
          }
          title={t.authState.notActivated.title}
          message={t.authState.notActivated.message}
          actions={[
            { label: t.authState.notActivated.recheck, icon: 'refresh', onPress: onRetry },
            { label: t.authState.notActivated.other, variant: 'outline', onPress: onOtherAccount },
          ]}
        />
      );
    case 'account_suspended':
      return (
        <StatusScreen
          variant="auth"
          visual={
            <StatusIcon tone="danger">
              <Ionicons name="pause-circle-outline" size={52} color={colors.dangerFill} />
            </StatusIcon>
          }
          title={t.authState.suspended.title}
          message={t.authState.suspended.message}
          actions={[{ label: t.authState.suspended.other, onPress: onOtherAccount }]}
        />
      );
    case 'domain_not_allowed':
      return (
        <StatusScreen
          variant="auth"
          visual={
            <StatusIcon tone="danger" size={72}>
              <IconStack base="shield-outline" overlay="close" size={40} color={colors.dangerFill} overlayScale={0.5} />
            </StatusIcon>
          }
          title={t.authState.domain.title}
          message={t.authState.domain.message}
          extra={email ? <EmailChip email={email} badge={t.authState.domain.badge} /> : null}
          actions={[{ label: t.authState.domain.other, onPress: onOtherAccount }]}
        />
      );
    case 'school_inactive':
      return (
        <StatusScreen
          variant="auth"
          visual={
            <StatusIcon tone="danger" size={80}>
              <IconStack base="business" overlay="close" size={42} color={colors.dangerFill} overlayColor={colors.dangerSurface} overlayScale={0.5} />
            </StatusIcon>
          }
          title={t.authState.schoolDisabled.title}
          message={t.authState.schoolDisabled.message}
          actions={[{ label: t.authState.schoolDisabled.other, onPress: onOtherAccount }]}
        />
      );
    default:
      return (
        <StatusScreen
          variant="auth"
          visual={
            <StatusIcon tone="danger" size={80}>
              <Ionicons name="alert-circle-outline" size={44} color={colors.dangerFill} />
            </StatusIcon>
          }
          title={t.authState.failed.title}
          message={t.authState.failed.message}
          actions={[{ label: t.authState.failed.retry, icon: 'refresh', onPress: onRetry }]}
        />
      );
  }
}

function EmailChip({ email, badge }: { email: string; badge: string }) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Ionicons name="mail-outline" size={15} color={colors.textSecondary} />
      <AppText variant="caption" numberOfLines={1} style={[styles.email, { color: colors.textPrimary }]}>
        {email}
      </AppText>
      <View style={[styles.badge, { backgroundColor: colors.dangerSurface }]}>
        <AppText variant="caption" style={[styles.badgeText, { color: colors.danger }]}>
          {badge}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'stretch',
    marginHorizontal: 24,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  email: { flexShrink: 1, fontSize: 12, textAlign: 'left' },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: '700' },
});
