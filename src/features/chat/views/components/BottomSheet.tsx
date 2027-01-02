import { useStrings } from '@/i18n';
import { AppText } from '@/shared/ui';
import { radius, spacing, useThemedStyles, type ThemeColors } from '@/themes';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
  // Contenu long : la feuille prend au plus 80 % de l'écran et son contenu défile.
  scrollable?: boolean;
};

// Feuille du bas (fond assombri, glisse depuis le bas). Se ferme en touchant le fond.
export function BottomSheet({ visible, title, onClose, children, scrollable = false }: Props) {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t.filters.close} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.handle} />
          {title ? (
            <AppText variant="title" numberOfLines={2} style={styles.title}>
              {title}
            </AppText>
          ) : null}
          {scrollable ? (
            <ScrollView style={{ maxHeight: height * 0.62 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator>
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </View>
      </View>
    </Modal>
  );
}

export function SheetRow({
  label,
  detail,
  icon,
  onPress,
  danger = false,
  children,
}: {
  label: string;
  // Précision affichée sous le libellé (ex. groupes de l'espace).
  detail?: string;
  icon?: ReactNode;
  onPress: () => void;
  danger?: boolean;
  children?: ReactNode;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon}
      <View style={styles.rowText}>
        <AppText variant="button" style={[styles.rowLabel, danger && styles.danger]}>
          {label}
        </AppText>
        {detail ? (
          <AppText variant="caption" style={styles.rowDetail} numberOfLines={1}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {children}
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  scrollContent: { gap: spacing.sm, paddingBottom: spacing.sm },
  title: { fontSize: 20, textAlign: 'center', marginBottom: spacing.sm },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
  },
  rowText: { flex: 1 },
  rowLabel: { textAlign: 'left' },
  rowDetail: { textAlign: 'left', color: colors.textSecondary },
  pressed: { backgroundColor: colors.surfaceTint },
  danger: { color: colors.danger },
});
