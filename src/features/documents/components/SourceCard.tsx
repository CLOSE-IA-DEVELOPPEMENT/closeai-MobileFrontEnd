import { AppText } from '@/shared/ui';
import { colors, radius, spacing, typography } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

type IconName = keyof typeof Ionicons.glyphMap;

type Props = {
  icon: IconName;
  iconColor: string;
  tileColor: string;
  title: string;
  description: string;
  onPress: () => void;
};

export function SourceCard({ icon, iconColor, tileColor, title, description, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.tile, { backgroundColor: tileColor }]}>
        <Ionicons name={icon} size={30} color={iconColor} />
      </View>
      <View style={styles.texts}>
        <AppText variant="button" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="caption">{description}</AppText>
      </View>
      <Ionicons name="chevron-forward" size={22} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  pressed: { backgroundColor: colors.surfaceTint },
  tile: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  title: { fontWeight: typography.weight.bold },
});