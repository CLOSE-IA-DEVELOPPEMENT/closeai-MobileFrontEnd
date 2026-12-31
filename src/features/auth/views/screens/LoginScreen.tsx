import { BrandHeader, Card, Screen } from '@/shared/ui';
import { spacing } from '@/themes';
import { StyleSheet, View } from 'react-native';
import { ContactSchoolLink } from '../components/ContactSchoolLink';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { LoginErrorMessage } from '../components/LoginErrorMessage';
import { WelcomeText } from '../components/WelcomeText';
import { AuthStateScreen, FULL_SCREEN_ERRORS, VerifyingScreen } from '../components/AuthStateScreen';
import { useLoginViewModel } from '../../viewmodels/useLoginViewModel';

export function LoginScreen() {
  const { phase, isLoading, error, email, handleGoogleLogin, retry, chooseAnotherAccount } = useLoginViewModel();

  if (phase === 'verifying') return <VerifyingScreen />;

  if (error && FULL_SCREEN_ERRORS.includes(error.kind)) {
    return <AuthStateScreen kind={error.kind} email={email} onRetry={retry} onOtherAccount={chooseAnotherAccount} />;
  }

  return (
    <Screen background="shapes" style={styles.container}>
      <Card style={styles.card}>
        <BrandHeader />
        <WelcomeText />
        <View style={styles.actions}>
          <GoogleSignInButton onPress={handleGoogleLogin} loading={isLoading} />
          {error && <LoginErrorMessage kind={error.kind} detail={error.detail} />}
          <ContactSchoolLink />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xl,
  },
  actions: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.md,
  },
});
