import { AppText } from '@/shared/ui';
import { radius, spacing } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

// Éléments d'interface posés sur l'image de la caméra : toujours sombres et translucides
// pour rester lisibles quel que soit le thème de l'application.
export const OVERLAY = {
  panel: 'rgba(12, 8, 10, 0.72)',
  panelSolid: '#1A1014',
  text: '#FFFFFF',
  muted: 'rgba(255,255,255,0.72)',
  accent: '#FF8F1F',
  success: '#4ADE80',
};

type IconName = ComponentProps<typeof Ionicons>['name'];

export function OverlayPanel({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function OverlayButton({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled = false,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, primary ? styles.buttonPrimary : styles.buttonGhost, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {icon ? <Ionicons name={icon} size={18} color={primary ? '#1A1014' : OVERLAY.text} /> : null}
      <AppText variant="button" style={{ color: primary ? '#1A1014' : OVERLAY.text }} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: OVERLAY.panel, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  button: { minHeight: 46, paddingHorizontal: 18, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonPrimary: { backgroundColor: OVERLAY.accent },
  buttonGhost: { backgroundColor: 'rgba(255,255,255,0.16)' },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
});
