import { BrandHeader, Card, Screen } from '@/shared/ui';
import { spacing } from '@/themes';
import { StyleSheet } from 'react-native';
import { WelcomeText } from '../components/WelcomeText';

export function LoginScreen() {
  return (
    <Screen showShapes style={styles.container}>
      <Card style={styles.card}>
        <BrandHeader />
        <WelcomeText />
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