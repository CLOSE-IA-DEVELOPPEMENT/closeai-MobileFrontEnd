import { useStrings } from '@/i18n';
import { AppText, RoundButton } from '@/shared/ui';
import { colors, radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Equipment, EquipmentStep, ProofDocument } from '../../models/assistance.type';
import { PanelButton } from './PanelButton';

type Props = {
  equipment: Equipment;
  step: EquipmentStep | null;
  stepIndex: number;
  confirmed: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onProof: (proof: ProofDocument) => void;
  onClose: () => void;
  // Autres actions de l'étape.
  children?: ReactNode;
};

// Étape en cours : elle reste lisible ici même quand la caméra ne voit plus le QR code.
export function StepPanel({ equipment, step, stepIndex, confirmed, onPrevious, onNext, onProof, onClose, children }: Props) {
  const t = useStrings();
  const count = equipment.steps.length;
  const proof = step?.proof ?? null;

  return (
    <View style={styles.content}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText style={styles.name} numberOfLines={1}>
            {equipment.name}
          </AppText>
          {equipment.location ? (
            <AppText variant="caption" numberOfLines={1}>
              {equipment.location}
            </AppText>
          ) : null}
        </View>
        <View style={styles.round}>
          <RoundButton icon="close" label={t.assistance.close} onPress={onClose} />
        </View>
      </View>

      {step ? (
        <>
          <View style={styles.steps}>
            <StepArrow icon="chevron-back" label={t.assistance.previous} onPress={onPrevious} disabled={stepIndex === 0} />
            <AppText variant="caption" style={styles.counter}>
              {t.assistance.step(stepIndex + 1, count)}
            </AppText>
            {confirmed ? (
              <Ionicons name="checkmark-circle" size={20} color={colors.success} accessibilityLabel={t.assistance.intervention.confirmed} />
            ) : null}
            <StepArrow icon="chevron-forward" label={t.assistance.next} onPress={onNext} disabled={stepIndex === count - 1} />
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.text}>
            <AppText style={styles.title}>{step.title}</AppText>
            <AppText style={styles.instruction}>{step.instruction}</AppText>
            {step.warning ? (
              <View style={styles.warning} accessibilityRole="alert">
                <Ionicons name="warning" size={18} color={colors.danger} />
                <AppText style={styles.warningText}>{step.warning}</AppText>
              </View>
            ) : null}
          </ScrollView>
          <View style={styles.buttons}>
            {proof ? (
              <PanelButton
                tone="proof"
                icon="document-text-outline"
                label={proof.page ? t.assistance.proofPage(proof.page) : t.assistance.proof}
                onPress={() => onProof(proof)}
              />
            ) : null}
            {children}
          </View>
        </>
      ) : (
        <>
          <AppText style={styles.instruction}>{equipment.description || t.assistance.noSteps}</AppText>
          <View style={styles.buttons}>{children}</View>
        </>
      )}
    </View>
  );
}

type ArrowProps = { icon: 'chevron-back' | 'chevron-forward'; label: string; onPress: () => void; disabled: boolean };

function StepArrow({ icon, label, onPress, disabled }: ArrowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.arrow, (pressed || disabled) && styles.faded]}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  counter: { fontWeight: '600' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  faded: { opacity: 0.35 },
  content: { gap: spacing.sm + 4 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  round: { borderRadius: 22, backgroundColor: colors.primary },
  name: { fontSize: 17, fontWeight: '700', textAlign: 'left', color: colors.primary },
  scroll: { flexGrow: 0, maxHeight: 130 },
  text: { gap: spacing.xs + 2 },
  title: { fontSize: 16, fontWeight: '600', textAlign: 'left', color: colors.textPrimary },
  instruction: { textAlign: 'left', color: colors.textPrimary },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerSurface,
  },
  warningText: { flex: 1, textAlign: 'left', fontWeight: '600', color: colors.danger },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
