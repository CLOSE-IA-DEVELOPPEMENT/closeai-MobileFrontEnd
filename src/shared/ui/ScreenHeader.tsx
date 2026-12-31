import { radius, spacing, useColors, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  onMenu?: () => void;
  menuLabel?: string;
  right?: ReactNode;
  align?: 'start' | 'center';
  // Titre de détail : 22 px / 600 au lieu de 24 px / 700.
  compact?: boolean;
  // Contenu sous le titre (par exemple une pastille).
  children?: ReactNode;
};

// Bande bordeaux des écrans principaux et de détail (coins du bas arrondis, titre blanc).
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  backLabel,
  onMenu,
  menuLabel,
  right,
  align = 'start',
  compact = false,
  children,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const hasLeft = Boolean(onBack || onMenu);
  const centered = align === 'center';

  return (
    <View style={[styles.band, { paddingTop: insets.top + spacing.sm }]}>
      <StatusBar style="light" />
      <View style={styles.row}>
        {onBack ? (
          <RoundButton icon="arrow-back" label={backLabel} onPress={onBack} />
        ) : onMenu ? (
          <RoundButton icon="menu" label={menuLabel} onPress={onMenu} />
        ) : null}

        <View style={[styles.titles, centered && styles.titlesCentered]}>
          <AppText
            variant="title"
            accessibilityRole="header"
            numberOfLines={centered ? 2 : 1}
            style={[styles.title, compact && styles.titleCompact, centered && styles.textCentered]}
          >
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" style={[styles.subtitle, centered && styles.textCentered]}>
              {subtitle}
            </AppText>
          ) : null}
        </View>

        {right ?? (centered && hasLeft ? <View style={styles.spacer} /> : null)}
      </View>
      {children}
    </View>
  );
}

export function RoundButton({
  icon,
  label,
  onPress,
  badge = 0,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label?: string;
  onPress: () => void;
  // Pastille rouge avec le nombre d'éléments non lus (0 = aucune).
  badge?: number;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={badge > 0 ? `${label ?? ''} (${badge})` : label}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={24} color={colors.white} />
      {badge > 0 ? (
        <View style={styles.badge}>
          <AppText variant="caption" style={styles.badgeText}>
            {badge > 9 ? '9+' : String(badge)}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  band: {
    backgroundColor: colors.band,
    borderBottomLeftRadius: radius.band,
    borderBottomRightRadius: radius.band,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  pressed: { opacity: 0.8 },
  badge: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.dangerFill, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.band },
  badgeText: { color: '#FFFFFF', fontSize: 10, lineHeight: 12, fontWeight: '700' },
  spacer: { width: 44, height: 44 },
  titles: { flex: 1, gap: 2 },
  titlesCentered: { alignItems: 'center' },
  title: { fontSize: 24, color: colors.white },
  titleCompact: { fontSize: 22, fontWeight: '600' },
  textCentered: { textAlign: 'center' },
  subtitle: { color: colors.onBandMuted },
});
