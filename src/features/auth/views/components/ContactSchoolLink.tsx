import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { spacing } from '@/themes';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

export function ContactSchoolLink() {
  const t = useStrings();
  const handlePress = () => Alert.alert(t.login.contactTitle, t.login.contactMessage);

  return (
    <View style={styles.container}>
      <AppText variant="caption">{t.login.noAccount}</AppText>
      <Pressable onPress={handlePress} accessibilityRole="link" hitSlop={8}>
        <AppText variant="link" style={styles.link}>
          {t.login.contactSchool}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs },
  link: { textDecorationLine: 'underline' },
});