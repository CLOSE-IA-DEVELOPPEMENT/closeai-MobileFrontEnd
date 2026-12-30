import { fontFamilyFor, typography, useTheme, useThemedStyles, type ThemeColors } from '@/themes';
import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';

type Variant = 'brand' | 'tagline' | 'title' | 'body' | 'button' | 'caption' | 'link';
type Props = TextProps & { variant?: Variant };

export function AppText({ variant = 'body', style, ...rest }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { fontScale } = useTheme();
  const { fontWeight, fontSize, lineHeight, ...flat } = (StyleSheet.flatten([styles[variant], style]) ?? {}) as TextStyle;
  // « Taille du texte » (Paramètres) : toute la typographie suit le même coefficient.
  const scaled: TextStyle = {
    ...flat,
    ...(fontSize !== undefined ? { fontSize: Math.round(fontSize * fontScale * 10) / 10 } : {}),
    ...(lineHeight !== undefined ? { lineHeight: Math.round(lineHeight * fontScale * 10) / 10 } : {}),
  };
  return <Text style={[scaled, { fontFamily: fontFamilyFor(fontWeight) }]} {...rest} />;
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    brand: {
      fontSize: typography.size.brand,
      fontWeight: typography.weight.bold,
      color: colors.primaryText,
    },
    tagline: {
      fontSize: typography.size.micro,
      fontWeight: typography.weight.semibold,
      color: colors.textSecondary,
      letterSpacing: 1.4,
      textTransform: 'uppercase',
      textAlign: 'center',
    },
    title: {
      fontSize: typography.size.welcome,
      fontWeight: typography.weight.bold,
      color: colors.primaryText,
    },
    body: {
      fontSize: typography.size.body,
      lineHeight: 21,
      fontWeight: typography.weight.regular,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    button: {
      fontSize: typography.size.button,
      fontWeight: typography.weight.semibold,
      color: colors.textPrimary,
    },
    caption: {
      fontSize: typography.size.caption,
      fontWeight: typography.weight.regular,
      color: colors.textSecondary,
    },
    link: {
      fontSize: typography.size.caption,
      fontWeight: typography.weight.semibold,
      color: colors.link,
    },
  });
