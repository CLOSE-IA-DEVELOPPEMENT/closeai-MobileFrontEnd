import { fr } from '@/i18n';
import { colors, spacing } from '@/themes';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { Logo } from './Logo';

export function BrandHeader() {
  return (
    <View style={styles.container}>
      <Logo />
      <AppText variant="brand">
        {fr.brand.name}{' '}
        <AppText variant="brand" style={styles.accent}>
          {fr.brand.accent}
        </AppText>
      </AppText>
      <AppText variant="tagline">{fr.brand.tagline}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs },
  accent: { color: colors.primary },
});