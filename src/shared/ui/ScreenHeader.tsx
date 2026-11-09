import { colors, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
};

export function ScreenHeader({ title, subtitle, onBack, backLabel }: Props) {
  return (
    <View style={styles.container}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
      ) : null}
      <AppText variant="title" style={styles.title} accessibilityRole="header">
        {title}
      </AppText>
      {subtitle ? <AppText variant="body">{subtitle}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  back: {
    alignSelf: 'flex-start',
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceTint,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { textAlign: 'center' },
});