import { useStrings } from '@/i18n';
import { radius, softShadow, spacing, useColors, useReduceMotion, useTheme, useThemedStyles, type ThemeColors } from '@/themes';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, type ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { AppText } from './AppText';
import { Logo } from './Logo';
import { Screen } from './Screen';

export type StatusAction = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
};

type Props = {
  // « auth » : vagues du haut + logo (états de connexion). « app » : vagues du bas (erreurs, maintenance).
  variant: 'auth' | 'app';
  visual: ReactNode;
  title: string;
  message?: string;
  badge?: { icon: keyof typeof Ionicons.glyphMap; label: string };
  extra?: ReactNode;
  actions?: StatusAction[];
  footnote?: string;
  // Boutons collés en bas de l'écran (connexion) ou sous le texte (erreurs).
  pinActions?: boolean;
};

// Écran plein cadre d'un état : icône, titre, explication et actions.
export function StatusScreen({ variant, visual, title, message, badge, extra, actions = [], footnote, pinActions }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { isDark } = useTheme();
  const pinned = pinActions ?? variant === 'auth';
  const buttons = (
    <View style={[styles.actions, pinned && { paddingBottom: spacing.md }]}>
      {actions.map((action) => (
        <ActionButton key={action.label} action={action} />
      ))}
      {footnote ? (
        <AppText variant="caption" style={styles.footnote}>
          {footnote}
        </AppText>
      ) : null}
    </View>
  );

  return (
    <Screen background={variant === 'auth' ? 'shapes' : 'plain'}>
      {variant === 'app' ? <StatusBar style={isDark ? 'light' : 'dark'} /> : null}
      {variant === 'app' ? <BottomWaves /> : null}
      <View style={styles.body} accessibilityViewIsModal={false}>
        {variant === 'auth' ? <BrandMark /> : null}
        <View style={styles.visual}>{visual}</View>
        {badge ? (
          <View style={styles.badge}>
            <Ionicons name={badge.icon} size={13} color={styles.badgeText.color} />
            <AppText variant="caption" style={styles.badgeText}>
              {badge.label}
            </AppText>
          </View>
        ) : null}
        <AppText variant="title" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        {message ? (
          <AppText variant="body" style={styles.message}>
            {message}
          </AppText>
        ) : null}
        {extra}
        {!pinned ? buttons : null}
      </View>
      {pinned ? buttons : null}
    </Screen>
  );
}

function ActionButton({ action }: { action: StatusAction }) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const outline = action.variant === 'outline';
  return (
    <Pressable
      onPress={action.onPress}
      disabled={action.disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: action.disabled }}
      style={({ pressed }) => [styles.button, outline ? styles.buttonOutline : styles.buttonPrimary, pressed && styles.pressed, action.disabled && styles.disabled]}
    >
      {action.icon ? <Ionicons name={action.icon} size={17} color={outline ? colors.primaryText : colors.white} /> : null}
      <AppText variant="button" style={[styles.buttonLabel, { color: outline ? colors.primaryText : colors.white }]}>
        {action.label}
      </AppText>
    </Pressable>
  );
}

function BrandMark() {
  const t = useStrings();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.brand}>
      <Logo size={38} disc="white" />
      <AppText style={styles.brandName}>
        {t.brand.name}{' '}
        <AppText style={styles.brandAccent}>{t.brand.accent}</AppText>
      </AppText>
    </View>
  );
}

// Carré arrondi teinté qui porte l'illustration (rose pour les erreurs, pêche sinon).
export function StatusIcon({
  tone = 'peach',
  shape = 'box',
  size = 88,
  children,
}: {
  tone?: 'danger' | 'peach' | 'neutral';
  shape?: 'box' | 'circle';
  size?: number;
  children: ReactNode;
}) {
  const colors = useColors();
  const background = tone === 'danger' ? colors.dangerSurface : tone === 'neutral' ? colors.neutralSurface : colors.peach;
  return (
    <View
      style={[
        { width: size, height: size, alignItems: 'center', justifyContent: 'center', backgroundColor: background },
        { borderRadius: shape === 'circle' ? size / 2 : size * 0.3 },
        tone !== 'peach' || shape === 'box' ? softShadow : null,
      ]}
    >
      {children}
    </View>
  );
}

// Deux icônes superposées (par exemple un bouclier et un cadenas).
export function IconStack({
  base,
  overlay,
  size = 48,
  color,
  overlayColor,
  overlayScale = 0.5,
}: {
  base: keyof typeof Ionicons.glyphMap;
  overlay?: keyof typeof Ionicons.glyphMap;
  size?: number;
  color: string;
  overlayColor?: string;
  overlayScale?: number;
}) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={base} size={size} color={color} />
      {overlay ? (
        <View style={{ position: 'absolute' }}>
          <Ionicons name={overlay} size={size * overlayScale} color={overlayColor ?? color} />
        </View>
      ) : null}
    </View>
  );
}

// Logo entouré d'un arc orange qui tourne (vérification du compte).
export function SpinnerLogo({ size = 80 }: { size?: number }) {
  const colors = useColors();
  const reduce = useReduceMotion();
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [reduce, turn]);

  const stroke = 5;
  const box = size + 28;
  const radiusRing = (box - stroke) / 2;
  const circumference = 2 * Math.PI * radiusRing;
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="progressbar">
      <Svg width={box} height={box} style={{ position: 'absolute' }}>
        <Circle cx={box / 2} cy={box / 2} r={radiusRing} stroke={colors.peach} strokeWidth={stroke} fill="none" opacity={0.7} />
      </Svg>
      <Animated.View style={{ position: 'absolute', width: box, height: box, transform: [{ rotate }] }}>
        <Svg width={box} height={box}>
          <Circle
            cx={box / 2}
            cy={box / 2}
            r={radiusRing}
            stroke={colors.accent}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference * 0.28} ${circumference}`}
          />
        </Svg>
      </Animated.View>
      <Logo size={size * 0.7} disc="white" />
    </View>
  );
}

function BottomWaves() {
  const colors = useColors();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} height={130} width="100%" viewBox="0 0 390 130" preserveAspectRatio="none">
        <Path d="M0 50C70 24 150 58 230 42C300 28 350 36 390 22V130H0Z" fill={colors.shapes.peche} fillOpacity={0.55} />
        <Path d="M0 84C80 62 150 94 230 78C300 64 350 70 390 58V130H0Z" fill={colors.shapes.peche} fillOpacity={0.9} />
      </Svg>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, gap: spacing.md },
    brand: { alignItems: 'center', gap: 2, marginBottom: spacing.xs },
    brandName: { fontSize: 13, fontWeight: '700', color: colors.primaryText },
    brandAccent: { fontSize: 13, fontWeight: '700', color: colors.accent },
    visual: { alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.neutralSurface,
      borderRadius: radius.pill,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    badgeText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
    title: { fontSize: 22, lineHeight: 30, textAlign: 'center', maxWidth: 320 },
    message: { fontSize: 13, lineHeight: 20, textAlign: 'center', maxWidth: 320, color: colors.textSecondary },
    actions: { alignSelf: 'stretch', gap: spacing.sm, paddingHorizontal: spacing.lg, marginTop: spacing.sm, alignItems: 'stretch' },
    button: {
      minHeight: 50,
      borderRadius: radius.pill,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
    },
    buttonPrimary: { backgroundColor: colors.primary },
    buttonOutline: { borderWidth: 1.5, borderColor: colors.primaryText, backgroundColor: 'transparent' },
    buttonLabel: { fontSize: 15 },
    pressed: { opacity: 0.85 },
    disabled: { opacity: 0.5 },
    footnote: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xs },
  });
