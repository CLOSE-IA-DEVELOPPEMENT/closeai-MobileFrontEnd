import { useStrings } from '@/i18n';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';

// Étiquettes des groupes d'un espace, d'un document ou d'un profil. Au-delà de « max » : « +2 ».
export function GroupTags({ names, max = 3 }: { names: string[]; max?: number }) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  if (names.length === 0) return null;
  const shown = names.slice(0, max);
  const hidden = names.length - shown.length;
  return (
    <View style={styles.row} accessible accessibilityLabel={t.groups.label(names.join(', '))}>
      {shown.map((name) => (
        <View key={name} style={styles.tag}>
          <Ionicons name="people-outline" size={12} color={colors.primaryText} />
          <AppText style={styles.text} numberOfLines={1}>
            {name}
          </AppText>
        </View>
      ))}
      {hidden > 0 ? <AppText style={styles.text}>{`+${hidden}`}</AppText> : null}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.peach,
  },
  text: { flexShrink: 1, fontSize: 12, fontWeight: '600', color: colors.primaryText },
});
