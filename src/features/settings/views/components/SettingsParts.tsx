import { AppText } from '@/shared/ui';
import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      <AppText variant="caption" accessibilityRole="header" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </AppText>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

export function SettingsLabel({ children }: { children: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <AppText variant="caption" style={styles.label}>
      {children}
    </AppText>
  );
}

export function Divider() {
  const styles = useThemedStyles(makeStyles);
  return <View style={styles.divider} />;
}

type Icon = ComponentProps<typeof Ionicons>['name'];

export function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (next: boolean) => void }) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.rowBetween}>
      <AppText style={styles.rowLabel}>{label}</AppText>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.border}
      />
    </View>
  );
}

export function LinkRow({ icon, label, value, onPress }: { icon?: Icon; label: string; value?: string; onPress: () => void }) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} style={({ pressed }) => [styles.rowBetween, pressed && styles.pressed]}>
      <View style={styles.rowLeft}>
        {icon ? <Ionicons name={icon} size={20} color={colors.primaryText} /> : null}
        <AppText style={styles.rowLabel}>{label}</AppText>
      </View>
      <View style={styles.rowLeft}>
        {value ? (
          <AppText variant="caption" style={styles.value}>
            {value}
          </AppText>
        ) : null}
        <Ionicons name="chevron-forward" size={18} color={colors.iconInactive} />
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    section: { gap: 6, marginTop: spacing.sm },
    sectionTitle: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 1, textAlign: 'left', paddingHorizontal: 4 },
    card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.sm + 4 },
    label: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', textAlign: 'left' },
    divider: { height: 1, backgroundColor: colors.border },
    rowBetween: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    rowLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
    rowLabel: { color: colors.textPrimary, fontSize: 14, textAlign: 'left', flexShrink: 1 },
    value: { color: colors.textSecondary },
    pressed: { opacity: 0.75 },
  });
