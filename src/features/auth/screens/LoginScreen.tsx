import { BrandHeader, Card, Screen } from '@/shared/ui';
import { spacing } from '@/themes';
import { GoogleSigninButton } from '@react-native-google-signin/google-signin';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { WelcomeText } from '../components/WelcomeText';
import { useLoginViewsModel } from '../viewsModels/useLoginViewsModels';

export function LoginScreen() {
  const { isLoading, handleGoogleLogin } = useLoginViewsModel();

  return (
    <Screen showShapes style={styles.container}>
      <Card style={styles.card}>
        <BrandHeader />
        <WelcomeText />

        <GoogleSigninButton
          size={GoogleSigninButton.Size.Wide}
          color={GoogleSigninButton.Color.Dark}
          onPress={handleGoogleLogin}
          disabled={isLoading}
        />
        {isLoading && <ActivityIndicator />}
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
    gap: spacing.xl,
    paddingVertical: spacing.xl,
  },
});