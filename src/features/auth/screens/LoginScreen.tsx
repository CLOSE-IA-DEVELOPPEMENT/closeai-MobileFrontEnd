import { Card, Screen } from '@/shared/ui';
import { spacing } from '@/themes';
import { StyleSheet, Text } from 'react-native';

export function LoginScreen() {
  return (
    <Screen showShapes style={styles.container}>
      <Card>
        <Text>Carte de connexion</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
});