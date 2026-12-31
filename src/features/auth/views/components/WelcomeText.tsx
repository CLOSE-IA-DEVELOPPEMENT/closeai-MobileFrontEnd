import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing } from '@/themes';
import { StyleSheet, View } from 'react-native';

export function WelcomeText() {
  const t = useStrings();
  return (
    <View style={styles.container}>
      <AppText variant="title">{t.login.title}</AppText>
      <AppText variant="body">{t.login.subtitle}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm },
});