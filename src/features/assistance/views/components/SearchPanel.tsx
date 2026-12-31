import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Equipment } from '../../models/assistance.type';
import type { ScanNotice } from '../../viewmodels/useAssistanceViewModel';
import { PanelButton } from './PanelButton';

type Props = {
  loading: boolean;
  notice: ScanNotice | null;
  equipments: Equipment[];
  onOpen: (equipmentId: string) => void;
  onRetry: () => void;
};

// Avant la reconnaissance : consigne, problème éventuel, et choix manuel si le QR code est illisible.
export function SearchPanel({ loading, notice, equipments, onOpen, onRetry }: Props) {
  const t = useStrings();
  if (loading) {
    return (
      <View style={styles.row} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.primary} />
        <AppText style={styles.title}>{t.assistance.loading}</AppText>
      </View>
    );
  }
  return (
    <View style={styles.content}>
      <View style={styles.row} accessibilityLiveRegion="polite">
        <Ionicons
          name={notice ? 'alert-circle' : 'qr-code-outline'}
          size={24}
          color={notice ? colors.danger : colors.primary}
        />
        <AppText style={styles.title}>{notice ? t.assistance.notices[notice] : t.assistance.aim}</AppText>
      </View>
      {notice ? <PanelButton icon="refresh" label={t.assistance.scanAgain} onPress={onRetry} /> : null}
      {equipments.length > 0 ? (
        <>
          <AppText variant="caption">{t.assistance.chooseManually}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {equipments.map((equipment) => (
              <Pressable
                key={equipment.id}
                onPress={() => onOpen(equipment.id)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
              >
                <AppText style={styles.chipText}>{equipment.name}</AppText>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm + 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  title: { flex: 1, textAlign: 'left', fontWeight: '600', color: colors.textPrimary },
  chips: { gap: spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.peach,
  },
  chipText: { fontWeight: '600', color: colors.primary },
  pressed: { opacity: 0.8 },
});
