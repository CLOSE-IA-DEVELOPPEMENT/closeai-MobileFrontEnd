import { BottomSheet } from '@/features/chat/views/components/BottomSheet';
import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = { visible: boolean; title: string; value: number; onCancel: () => void; onConfirm: (minutes: number) => void };

const MINUTE_STEP = 5;

// Choix d'une heure : heures et minutes (par pas de 5) avec des flèches, sans module natif.
export function TimePickerSheet({ visible, title, value, onCancel, onConfirm }: Props) {
  const t = useStrings();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [hour, setHour] = useState(Math.floor(value / 60));
  const [minute, setMinute] = useState(value % 60);

  useEffect(() => {
    if (visible) {
      setHour(Math.floor(value / 60));
      setMinute(value % 60);
    }
  }, [visible, value]);

  const wrap = (next: number, size: number) => ((next % size) + size) % size;
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <BottomSheet visible={visible} title={title} onClose={onCancel}>
      <View style={styles.row}>
        <Column label={t.settings.timeHour} value={pad(hour)} onUp={() => setHour((h) => wrap(h + 1, 24))} onDown={() => setHour((h) => wrap(h - 1, 24))} />
        <AppText style={styles.colon}>:</AppText>
        <Column
          label={t.settings.timeMinute}
          value={pad(minute)}
          onUp={() => setMinute((m) => wrap(m + MINUTE_STEP, 60))}
          onDown={() => setMinute((m) => wrap(m - MINUTE_STEP, 60))}
        />
      </View>
      <View style={styles.buttons}>
        <Pressable onPress={onCancel} accessibilityRole="button" style={[styles.button, styles.cancel]}>
          <AppText variant="button" style={styles.cancelText}>
            {t.settings.timeCancel}
          </AppText>
        </Pressable>
        <Pressable onPress={() => onConfirm(hour * 60 + minute)} accessibilityRole="button" style={[styles.button, styles.confirm]}>
          <AppText variant="button" style={styles.confirmText}>
            {t.settings.timeConfirm}
          </AppText>
        </Pressable>
      </View>
    </BottomSheet>
  );

  function Column({ label, value: shown, onUp, onDown }: { label: string; value: string; onUp: () => void; onDown: () => void }) {
    return (
      <View style={styles.column} accessible accessibilityRole="adjustable" accessibilityLabel={`${label} ${shown}`}>
        <Pressable onPress={onUp} hitSlop={8} accessibilityLabel={t.settings.timeMore} style={styles.arrow}>
          <Ionicons name="chevron-up" size={26} color={colors.primaryText} />
        </Pressable>
        <AppText style={styles.digits}>{shown}</AppText>
        <Pressable onPress={onDown} hitSlop={8} accessibilityLabel={t.settings.timeLess} style={styles.arrow}>
          <Ionicons name="chevron-down" size={26} color={colors.primaryText} />
        </Pressable>
      </View>
    );
  }
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.md },
    column: { alignItems: 'center', gap: 4, minWidth: 84 },
    arrow: { width: 52, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.neutralSurface },
    digits: { fontSize: 42, lineHeight: 52, fontWeight: '700', color: colors.primaryText },
    colon: { fontSize: 36, fontWeight: '700', color: colors.textSecondary },
    buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
    button: { flex: 1, minHeight: 50, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
    cancel: { backgroundColor: colors.neutralSurface },
    cancelText: { color: colors.textPrimary },
    confirm: { backgroundColor: colors.primary },
    confirmText: { color: colors.white },
  });
