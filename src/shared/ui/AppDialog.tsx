import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';

export type DialogAction = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
};

type Props = {
  visible: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: 'danger' | 'info';
  title: string;
  message: string;
  actions: DialogAction[];
  // Appui sur le fond ou « retour » : ferme la fenêtre. Absent = la fenêtre ne se ferme pas toute seule.
  onDismiss?: () => void;
};

// Fenêtre de dialogue de la charte : pastille d'icône, titre, message, boutons en pilule.
export function AppDialog({ visible, icon, tone = 'info', title, message, actions, onDismiss }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const iconBackground = tone === 'danger' ? colors.dangerSurface : colors.peach;
  const iconColor = tone === 'danger' ? colors.dangerFill : colors.primaryText;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onDismiss} accessible={false} />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={[styles.iconCircle, { backgroundColor: iconBackground }]}>
            <Ionicons name={icon} size={24} color={iconColor} />
          </View>
          <AppText variant="title" accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
          <AppText variant="body" style={styles.message}>
            {message}
          </AppText>
          <View style={styles.actions}>
            {actions.map((action) => {
              const variant = action.variant ?? 'secondary';
              return (
                <Pressable
                  key={action.label}
                  onPress={action.onPress}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.button, styles[variant], pressed && styles.pressed]}
                >
                  <AppText variant="button" style={[styles.label, styles[`${variant}Label` as const]]}>
                    {action.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
    backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
    dialog: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    iconCircle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
    title: { fontSize: 18, textAlign: 'center' },
    message: { fontSize: 14, lineHeight: 21, textAlign: 'center', color: colors.textSecondary },
    actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
    button: { minHeight: 50, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
    pressed: { opacity: 0.85 },
    label: { fontSize: 15 },
    primary: { backgroundColor: colors.primary },
    primaryLabel: { color: colors.white },
    secondary: { backgroundColor: colors.neutralSurface },
    secondaryLabel: { color: colors.textPrimary },
    danger: { backgroundColor: colors.dangerFill },
    dangerLabel: { color: colors.white },
    outline: { borderWidth: 1.5, borderColor: colors.primaryText },
    outlineLabel: { color: colors.primaryText },
  });
