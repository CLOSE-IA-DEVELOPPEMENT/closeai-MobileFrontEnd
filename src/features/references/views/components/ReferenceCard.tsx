import { fr } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Reference } from '../../models/reference.type';

type Props = { reference: Reference; onPress: (reference: Reference) => void };

// Une source sous la réponse du chat : pastille jaune [n], nom du fichier, page. Touchable (56 px).
export function ReferenceCard({ reference, onPress }: Props) {
  const where = reference.page !== null ? fr.references.page(reference.page) : fr.references.image;

  return (
    <Pressable
      onPress={() => onPress(reference)}
      accessibilityRole="button"
      accessibilityLabel={fr.references.cardLabel(reference.marker, reference.documentName, where)}
      accessibilityHint={fr.references.cardHint}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.marker}>
        <AppText style={styles.markerText}>{reference.marker}</AppText>
      </View>
      <View style={styles.texts}>
        <AppText variant="button" numberOfLines={1} ellipsizeMode="middle" style={styles.name}>
          {reference.documentName}
        </AppText>
        <AppText variant="caption" style={styles.where}>
          {where}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.iconInactive} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md - 4,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.surfaceTint },
  // Jaune = preuve. Texte foncé sur le jaune, jamais de blanc.
  marker: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: colors.proof,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: { fontSize: 13, fontWeight: '700', color: colors.onAccent },
  texts: { flex: 1, gap: 1 },
  name: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, textAlign: 'left' },
  where: { textAlign: 'left' },
});